export function getPythonSyncScript(bridgeUrl: string = 'http://127.0.0.1:3847', brokerName: string = '', accountNumber: string = '', serverName: string = ''): string {
  return `"""
====================================================================
 Sid's Trading Journal - Read-Only Real-Time MT5 Connector
 Automatically streams live closed trades & account metrics to your journal.
 Requirements: pip install MetaTrader5 requests
====================================================================
"""
import sys
import time
import json
import datetime
import requests
import MetaTrader5 as mt5

JOURNAL_API_URL = "${bridgeUrl}"
HEALTH_URL = f"{JOURNAL_API_URL}/api/mt5/health"
DEALS_URL = f"{JOURNAL_API_URL}/api/mt5/deals"
ACCOUNT_URL = f"{JOURNAL_API_URL}/api/mt5/account"
BROKER_NAME = "${brokerName}"
ACCOUNT_NUMBER = "${accountNumber}"
SERVER_NAME = "${serverName}"
POLL_INTERVAL_SECONDS = 3

synced_deal_tickets = set()

def check_journal_api():
    try:
        res = requests.get(HEALTH_URL, timeout=3)
        if res.status_code == 200:
            print("  [OK] Connected to Sid's Trading Journal Local API (127.0.0.1)")
            return True
    except Exception as e:
        print(f"  [ERROR] Failed to connect to Journal API at {HEALTH_URL}: {e}")
        print("  -> Make sure Sid's Trading Journal desktop app is running.")
        return False

def init_mt5():
    if not mt5.initialize():
        print(f"  [ERROR] MetaTrader 5 initialization failed: {mt5.last_error()}")
        return False

    acc_info = mt5.account_info()
    if acc_info is None:
        print(f"  [ERROR] Could not fetch MT5 account info: {mt5.last_error()}")
        return False

    curr_acc = str(acc_info.login)
    curr_broker = acc_info.company or acc_info.server or BROKER_NAME or "MT5 Broker"
    print(f"  [OK] MT5 Connected: #{curr_acc} ({curr_broker}) | Balance: \${acc_info.balance:,.2f} | Server: {acc_info.server}")
    return True

def sync_account_info():
    acc_info = mt5.account_info()
    if acc_info is None:
        return
    try:
        payload = {
            "login": acc_info.login,
            "server": acc_info.server,
            "broker": acc_info.company or BROKER_NAME or "MT5 Broker",
            "currency": acc_info.currency,
            "balance": acc_info.balance,
            "equity": acc_info.equity,
            "margin": acc_info.margin,
            "freeMargin": acc_info.margin_free,
            "leverage": acc_info.leverage
        }
        requests.post(ACCOUNT_URL, json=payload, timeout=4)
    except Exception:
        pass

def sync_trades_from_mt5(is_realtime_loop=False):
    global synced_deal_tickets

    acc_info = mt5.account_info()
    if acc_info is None:
        if not mt5.initialize():
            return
        acc_info = mt5.account_info()
        if acc_info is None:
            return

    curr_acc = str(acc_info.login)
    curr_broker = acc_info.company or acc_info.server or BROKER_NAME or "MT5 Broker"
    curr_server = acc_info.server or SERVER_NAME or ""

    # Fetch history of the last 180 days
    from_date = datetime.datetime.now() - datetime.timedelta(days=180)
    to_date = datetime.datetime.now() + datetime.timedelta(days=1)

    deals = mt5.history_deals_get(from_date, to_date)
    if deals is None or len(deals) == 0:
        return

    # Map entry deals by position_id
    positions_entry_map = {}
    for deal in deals:
        if deal.entry == mt5.DEAL_ENTRY_IN:
            positions_entry_map[deal.position_id] = {
                'ticket': deal.ticket,
                'symbol': deal.symbol,
                'type': 'BUY' if deal.type == mt5.DEAL_TYPE_BUY else 'SELL',
                'volume': deal.volume,
                'price': deal.price,
                'time': datetime.datetime.fromtimestamp(deal.time).isoformat(),
                'magic': deal.magic,
                'comment': deal.comment
            }

    # Find closing deals
    new_trades = []
    for deal in deals:
        if deal.entry in (mt5.DEAL_ENTRY_OUT, mt5.DEAL_ENTRY_INOUT, mt5.DEAL_ENTRY_OUT_BY):
            deal_ticket = deal.ticket
            
            if deal_ticket in synced_deal_tickets:
                continue

            pos_in = positions_entry_map.get(deal.position_id, {})
            entry_price = pos_in.get('price', deal.price)
            open_time = pos_in.get('time', datetime.datetime.fromtimestamp(deal.time).isoformat())
            direction = pos_in.get('type', 'BUY' if deal.type == mt5.DEAL_TYPE_SELL else 'SELL')

            trade_item = {
                'position_id': str(deal.position_id),
                'deal_id': str(deal_ticket),
                'order_id': str(deal.order),
                'symbol': deal.symbol,
                'direction': direction,
                'volume': deal.volume,
                'entry_price': entry_price,
                'exit_price': deal.price,
                'open_time': open_time,
                'close_time': datetime.datetime.fromtimestamp(deal.time).isoformat(),
                'gross_profit': deal.profit,
                'commission': deal.commission,
                'swap': deal.swap,
                'net_pnl': deal.profit + deal.commission + deal.swap,
                'magic': deal.magic or pos_in.get('magic', 0),
                'comment': deal.comment or pos_in.get('comment', ''),
                'account_number': curr_acc,
                'broker_name': curr_broker,
                'server': curr_server
            }

            new_trades.append(trade_item)
            synced_deal_tickets.add(deal_ticket)

    if len(new_trades) > 0:
        print(f"  -> Found {len(new_trades)} newly closed MT5 trade(s). Syncing to journal...")
        try:
            headers = {
                'Content-Type': 'application/json',
                'X-MT5-Account-Number': curr_acc,
                'X-MT5-Broker': curr_broker,
                'X-MT5-Server': curr_server
            }
            res = requests.post(
                DEALS_URL, 
                json={'deals': new_trades, 'broker': curr_broker, 'account_number': curr_acc, 'server': curr_server}, 
                headers=headers, 
                timeout=8
            )
            if res.status_code == 200:
                data = res.json()
                print(f"  [SUCCESS] {data.get('imported', 0)} new trades synced to journal ({data.get('skipped', 0)} duplicates skipped).")
            else:
                print(f"  [ERROR] API responded with HTTP {res.status_code}: {res.text}")
        except Exception as e:
            print(f"  [ERROR] Network failed syncing trades to journal: {e}")

def main():
    print("====================================================================")
    print("  Sid's Trading Journal - Read-Only Real-Time MT5 Connector")
    print("====================================================================")
    
    if not check_journal_api():
        sys.exit(1)

    if not init_mt5():
        sys.exit(1)

    print("\\n  [ACTIVE] Real-Time Sync is now running.")
    print("  -> Keep this window open. Any closed trade in MT5 will appear in your journal automatically!")
    print("  -> Press Ctrl+C to stop.\\n")

    sync_account_info()
    sync_trades_from_mt5(is_realtime_loop=False)

    try:
        loop_counter = 0
        while True:
            time.sleep(POLL_INTERVAL_SECONDS)
            sync_trades_from_mt5(is_realtime_loop=True)
            loop_counter += 1
            if loop_counter % 5 == 0:
                sync_account_info()
    except KeyboardInterrupt:
        print("\\n  Stopping MT5 synchronizer. Goodbye!")
    finally:
        mt5.shutdown()

if __name__ == '__main__':
    main()
`;
}

export function getMql5EaScript(bridgeUrl: string = 'http://127.0.0.1:3847'): string {
  return `//+------------------------------------------------------------------+
//|                                SidsTradingJournalConnector.mq5   |
//|                        Copyright 2026, Sid's Trading Journal     |
//|                                    https://sidstradingjournal.app |
//+------------------------------------------------------------------+
#property copyright   "Sid's Trading Journal"
#property link        "https://sidstradingjournal.app"
#property version     "2.00"
#property description "Read-Only MetaTrader 5 Connector for Sid's Trading Journal Desktop App"
#property description "Automatically streams account metrics, open positions, and closed deals to your local journal."
#property description "READ-ONLY: Contains NO trading functions (Never places, modifies, or closes orders)."

//--- Input parameters
input group "=== Local API Connection Settings ==="
input string InpApiBaseUrl          = "${bridgeUrl}"; // Local Journal API URL (Default: ${bridgeUrl})
input int    InpTimerSeconds         = 3;                       // Sync Interval / Heartbeat (seconds)
input bool   InpSyncOpenPositions    = true;                    // Stream live open positions
input int    InpHistoryInitialDays   = 90;                      // Initial history sync lookback (days)

//--- Global state variables
datetime g_last_account_sync = 0;
datetime g_last_positions_sync = 0;
ulong    g_synced_deals[];
int      g_synced_deals_count = 0;

//+------------------------------------------------------------------+
//| Check if deal ticket was already synced in this session          |
//+------------------------------------------------------------------+
bool IsDealAlreadySynced(ulong ticket)
{
   for(int i = 0; i < g_synced_deals_count; i++)
   {
      if(g_synced_deals[i] == ticket)
         return true;
   }
   return false;
}

//+------------------------------------------------------------------+
//| Add deal ticket to session synced cache                          |
//+------------------------------------------------------------------+
void MarkDealSynced(ulong ticket)
{
   if(IsDealAlreadySynced(ticket)) return;
   
   g_synced_deals_count++;
   ArrayResize(g_synced_deals, g_synced_deals_count);
   g_synced_deals[g_synced_deals_count - 1] = ticket;
}

//+------------------------------------------------------------------+
//| Helper to perform HTTP POST to Local Journal API                 |
//+------------------------------------------------------------------+
int PostJsonToApi(string endpointPath, string jsonPayload)
{
   string fullUrl = InpApiBaseUrl + endpointPath;
   string headers = "Content-Type: application/json\\r\\n";
   
   char post_data[];
   StringToCharArray(jsonPayload, post_data, 0, WHOLE_ARRAY, CP_UTF8);
   int data_size = ArraySize(post_data);
   if(data_size > 0 && post_data[data_size - 1] == 0)
   {
      ArrayResize(post_data, data_size - 1);
   }

   char result_data[];
   string result_headers;
   int timeout_ms = 4000;

   ResetLastError();
   int res = WebRequest("POST", fullUrl, headers, timeout_ms, post_data, result_data, result_headers);
   
   if(res == -1)
   {
      int err = GetLastError();
      if(err == 4014) // ERR_FUNCTION_NOT_ALLOWED
      {
         Print("⚠️ WebRequest Error 4014: URL not allowed. In MT5 go to Tools -> Options -> Expert Advisors -> check 'Allow WebRequest for listed URL' and add: ", InpApiBaseUrl);
      }
      else
      {
         PrintFormat("⚠️ WebRequest failed to %s (Error code: %d). Is Sid's Trading Journal running?", fullUrl, err);
      }
   }
   return res;
}

//+------------------------------------------------------------------+
//| Harvest & Send MT5 Account Data (POST /api/mt5/account)          |
//+------------------------------------------------------------------+
void SendAccountData()
{
   long login = AccountInfoInteger(ACCOUNT_LOGIN);
   string server = AccountInfoString(ACCOUNT_SERVER);
   string broker = AccountInfoString(ACCOUNT_COMPANY);
   string currency = AccountInfoString(ACCOUNT_CURRENCY);
   double balance = AccountInfoDouble(ACCOUNT_BALANCE);
   double equity = AccountInfoDouble(ACCOUNT_EQUITY);
   double margin = AccountInfoDouble(ACCOUNT_MARGIN);
   double free_margin = AccountInfoDouble(ACCOUNT_MARGIN_FREE);
   long leverage = AccountInfoInteger(ACCOUNT_LEVERAGE);

   string json = StringFormat(
      "{\\"login\\":%d,\\"server\\":\\"%s\\",\\"broker\\":\\"%s\\",\\"currency\\":\\"%s\\",\\"balance\\":%.2f,\\"equity\\":%.2f,\\"margin\\":%.2f,\\"freeMargin\\":%.2f,\\"leverage\\":%d}",
      login, server, broker, currency, balance, equity, margin, free_margin, leverage
   );

   int res = PostJsonToApi("/api/mt5/account", json);
   if(res == 200)
   {
      g_last_account_sync = TimeCurrent();
   }
}

//+------------------------------------------------------------------+
//| Harvest & Send Open Positions (POST /api/mt5/positions)          |
//+------------------------------------------------------------------+
void SendOpenPositions()
{
   if(!InpSyncOpenPositions) return;

   int total = PositionsTotal();
   long login = AccountInfoInteger(ACCOUNT_LOGIN);

   string positions_json = "";
   int count = 0;

   for(int i = 0; i < total; i++)
   {
      ulong ticket = PositionGetTicket(i);
      if(ticket > 0)
      {
         ulong pos_id = PositionGetInteger(POSITION_IDENTIFIER);
         if(pos_id == 0) pos_id = ticket;
         
         string symbol = PositionGetString(POSITION_SYMBOL);
         long pos_type = PositionGetInteger(POSITION_TYPE);
         string direction = (pos_type == POSITION_TYPE_BUY) ? "BUY" : "SELL";
         double volume = PositionGetDouble(POSITION_VOLUME);
         double open_price = PositionGetDouble(POSITION_PRICE_OPEN);
         double current_price = PositionGetDouble(POSITION_PRICE_CURRENT);
         double sl = PositionGetDouble(POSITION_SL);
         double tp = PositionGetDouble(POSITION_TP);
         double profit = PositionGetDouble(POSITION_PROFIT);
         double swap = PositionGetDouble(POSITION_SWAP);
         long open_time = PositionGetInteger(POSITION_TIME);
         long magic = PositionGetInteger(POSITION_MAGIC);
         string comment = PositionGetString(POSITION_COMMENT);

         string item = StringFormat(
            "{\\"position_id\\":\\"%d\\",\\"ticket\\":\\"%d\\",\\"symbol\\":\\"%s\\",\\"direction\\":\\"%s\\",\\"volume\\":%.2f,\\"price_open\\":%.5f,\\"price_current\\":%.5f,\\"stop_loss\\":%.5f,\\"take_profit\\":%.5f,\\"profit\\":%.2f,\\"swap\\":%.2f,\\"open_time\\":\\"%s\\",\\"magic\\":%d,\\"comment\\":\\"%s\\",\\"account_number\\":\\"%d\\"}",
            pos_id, ticket, symbol, direction, volume, open_price, current_price, sl, tp, profit, swap,
            TimeToString((datetime)open_time, TIME_DATE|TIME_SECONDS), magic, comment, login
         );

         if(count > 0) positions_json += ",";
         positions_json += item;
         count++;
      }
   }

   string payload = StringFormat("{\\"positions\\":[%s],\\"account_number\\":\\"%d\\"}", positions_json, login);
   int res = PostJsonToApi("/api/mt5/positions", payload);
   if(res == 200)
   {
      g_last_positions_sync = TimeCurrent();
   }
}

//+------------------------------------------------------------------+
//| Extract details and Send a single closed deal (POST /api/mt5/deals)|
//+------------------------------------------------------------------+
void SendDealToJournal(ulong deal_ticket)
{
   if(deal_ticket == 0 || !HistoryDealSelect(deal_ticket)) return;

   long entry_type = HistoryDealGetInteger(deal_ticket, DEAL_ENTRY);
   if(entry_type != DEAL_ENTRY_OUT && entry_type != DEAL_ENTRY_INOUT && entry_type != DEAL_ENTRY_OUT_BY)
      return;

   string symbol = HistoryDealGetString(deal_ticket, DEAL_SYMBOL);
   long deal_type = HistoryDealGetInteger(deal_ticket, DEAL_TYPE);
   string dir = (deal_type == DEAL_TYPE_SELL) ? "BUY" : "SELL";
   
   double volume = HistoryDealGetDouble(deal_ticket, DEAL_VOLUME);
   double exit_price = HistoryDealGetDouble(deal_ticket, DEAL_PRICE);
   double profit = HistoryDealGetDouble(deal_ticket, DEAL_PROFIT);
   double commission = HistoryDealGetDouble(deal_ticket, DEAL_COMMISSION);
   double swap = HistoryDealGetDouble(deal_ticket, DEAL_SWAP);
   long close_time = HistoryDealGetInteger(deal_ticket, DEAL_TIME);
   long position_id = HistoryDealGetInteger(deal_ticket, DEAL_POSITION_ID);
   long order_id = HistoryDealGetInteger(deal_ticket, DEAL_ORDER);
   long magic = HistoryDealGetInteger(deal_ticket, DEAL_MAGIC);
   string comment = HistoryDealGetString(deal_ticket, DEAL_COMMENT);

   long login = AccountInfoInteger(ACCOUNT_LOGIN);
   string broker = AccountInfoString(ACCOUNT_COMPANY);
   string server = AccountInfoString(ACCOUNT_SERVER);

   double entry_price = exit_price;
   datetime open_time = (datetime)close_time;
   double sl = 0.0;
   double tp = 0.0;

   if(position_id > 0 && HistorySelectByPosition(position_id))
   {
      int pos_deals = HistoryDealsTotal();
      for(int d = 0; d < pos_deals; d++)
      {
         ulong dt = HistoryDealGetTicket(d);
         if(dt > 0 && HistoryDealGetInteger(dt, DEAL_ENTRY) == DEAL_ENTRY_IN)
         {
            entry_price = HistoryDealGetDouble(dt, DEAL_PRICE);
            open_time = (datetime)HistoryDealGetInteger(dt, DEAL_TIME);
            long orig_type = HistoryDealGetInteger(dt, DEAL_TYPE);
            dir = (orig_type == DEAL_TYPE_BUY) ? "BUY" : "SELL";
            if(magic == 0) magic = HistoryDealGetInteger(dt, DEAL_MAGIC);
            if(comment == "") comment = HistoryDealGetString(dt, DEAL_COMMENT);
            break;
         }
      }

      int pos_orders = HistoryOrdersTotal();
      for(int o = 0; o < pos_orders; o++)
      {
         ulong ot = HistoryOrderGetTicket(o);
         if(ot > 0 && HistoryOrderGetInteger(ot, ORDER_POSITION_ID) == position_id)
         {
            if(sl == 0.0) sl = HistoryOrderGetDouble(ot, ORDER_SL);
            if(tp == 0.0) tp = HistoryOrderGetDouble(ot, ORDER_TP);
         }
      }
   }

   string deal_json = StringFormat(
      "{\\"position_id\\":\\"%d\\",\\"deal_id\\":\\"%d\\",\\"order_id\\":\\"%d\\",\\"symbol\\":\\"%s\\",\\"direction\\":\\"%s\\",\\"volume\\":%.2f,\\"entry_price\\":%.5f,\\"exit_price\\":%.5f,\\"stop_loss\\":%.5f,\\"take_profit\\":%.5f,\\"gross_profit\\":%.2f,\\"commission\\":%.2f,\\"swap\\":%.2f,\\"net_pnl\\":%.2f,\\"open_time\\":\\"%s\\",\\"close_time\\":\\"%s\\",\\"magic\\":%d,\\"comment\\":\\"%s\\",\\"account_number\\":\\"%d\\",\\"broker\\":\\"%s\\",\\"server\\":\\"%s\\"}",
      position_id, deal_ticket, order_id, symbol, dir, volume, entry_price, exit_price, sl, tp, profit, commission, swap, (profit + commission + swap),
      TimeToString(open_time, TIME_DATE|TIME_SECONDS), TimeToString((datetime)close_time, TIME_DATE|TIME_SECONDS), magic, comment, login, broker, server
   );

   string payload = StringFormat("{\\"deals\\":[%s],\\"broker\\":\\"%s\\",\\"account_number\\":\\"%d\\",\\"server\\":\\"%s\\"}", deal_json, broker, login, server);
   int res = PostJsonToApi("/api/mt5/deals", payload);
   if(res == 200)
   {
      MarkDealSynced(deal_ticket);
      PrintFormat("✓ Deal #%d (%s %s %.2f | PnL: $%.2f) synced in real-time to Sid's Trading Journal!", deal_ticket, symbol, dir, volume, profit);
   }
}

//+------------------------------------------------------------------+
//| Sync Historical Deals from the specified timeframe               |
//+------------------------------------------------------------------+
void SyncDealsHistory(datetime fromTime, datetime toTime)
{
   if(!HistorySelect(fromTime, toTime)) return;

   int total = HistoryDealsTotal();
   long login = AccountInfoInteger(ACCOUNT_LOGIN);
   string broker = AccountInfoString(ACCOUNT_COMPANY);
   string server = AccountInfoString(ACCOUNT_SERVER);

   string batch_json = "";
   int batch_count = 0;
   ulong batch_tickets[];

   for(int i = 0; i < total; i++)
   {
      ulong deal_ticket = HistoryDealGetTicket(i);
      if(deal_ticket == 0 || IsDealAlreadySynced(deal_ticket)) continue;

      long entry_type = HistoryDealGetInteger(deal_ticket, DEAL_ENTRY);
      if(entry_type != DEAL_ENTRY_OUT && entry_type != DEAL_ENTRY_INOUT && entry_type != DEAL_ENTRY_OUT_BY)
         continue;

      string symbol = HistoryDealGetString(deal_ticket, DEAL_SYMBOL);
      long deal_type = HistoryDealGetInteger(deal_ticket, DEAL_TYPE);
      string dir = (deal_type == DEAL_TYPE_SELL) ? "BUY" : "SELL";
      double volume = HistoryDealGetDouble(deal_ticket, DEAL_VOLUME);
      double exit_price = HistoryDealGetDouble(deal_ticket, DEAL_PRICE);
      double profit = HistoryDealGetDouble(deal_ticket, DEAL_PROFIT);
      double commission = HistoryDealGetDouble(deal_ticket, DEAL_COMMISSION);
      double swap = HistoryDealGetDouble(deal_ticket, DEAL_SWAP);
      long close_time = HistoryDealGetInteger(deal_ticket, DEAL_TIME);
      long position_id = HistoryDealGetInteger(deal_ticket, DEAL_POSITION_ID);
      long order_id = HistoryDealGetInteger(deal_ticket, DEAL_ORDER);
      long magic = HistoryDealGetInteger(deal_ticket, DEAL_MAGIC);
      string comment = HistoryDealGetString(deal_ticket, DEAL_COMMENT);

      double entry_price = exit_price;
      datetime open_time = (datetime)close_time;
      double sl = 0.0;
      double tp = 0.0;

      if(position_id > 0 && HistorySelectByPosition(position_id))
      {
         int pos_deals = HistoryDealsTotal();
         for(int d = 0; d < pos_deals; d++)
         {
            ulong dt = HistoryDealGetTicket(d);
            if(dt > 0 && HistoryDealGetInteger(dt, DEAL_ENTRY) == DEAL_ENTRY_IN)
            {
               entry_price = HistoryDealGetDouble(dt, DEAL_PRICE);
               open_time = (datetime)HistoryDealGetInteger(dt, DEAL_TIME);
               long orig_type = HistoryDealGetInteger(dt, DEAL_TYPE);
               dir = (orig_type == DEAL_TYPE_BUY) ? "BUY" : "SELL";
               if(magic == 0) magic = HistoryDealGetInteger(dt, DEAL_MAGIC);
               if(comment == "") comment = HistoryDealGetString(dt, DEAL_COMMENT);
               break;
            }
         }
      }

      string item = StringFormat(
         "{\\"position_id\\":\\"%d\\",\\"deal_id\\":\\"%d\\",\\"order_id\\":\\"%d\\",\\"symbol\\":\\"%s\\",\\"direction\\":\\"%s\\",\\"volume\\":%.2f,\\"entry_price\\":%.5f,\\"exit_price\\":%.5f,\\"stop_loss\\":%.5f,\\"take_profit\\":%.5f,\\"gross_profit\\":%.2f,\\"commission\\":%.2f,\\"swap\\":%.2f,\\"net_pnl\\":%.2f,\\"open_time\\":\\"%s\\",\\"close_time\\":\\"%s\\",\\"magic\\":%d,\\"comment\\":\\"%s\\",\\"account_number\\":\\"%d\\",\\"broker\\":\\"%s\\",\\"server\\":\\"%s\\"}",
         position_id, deal_ticket, order_id, symbol, dir, volume, entry_price, exit_price, sl, tp, profit, commission, swap, (profit + commission + swap),
         TimeToString(open_time, TIME_DATE|TIME_SECONDS), TimeToString((datetime)close_time, TIME_DATE|TIME_SECONDS), magic, comment, login, broker, server
      );

      if(batch_count > 0) batch_json += ",";
      batch_json += item;

      ArrayResize(batch_tickets, batch_count + 1);
      batch_tickets[batch_count] = deal_ticket;
      batch_count++;

      if(batch_count >= 50)
      {
         string payload = StringFormat("{\\"deals\\":[%s],\\"broker\\":\\"%s\\",\\"account_number\\":\\"%d\\",\\"server\\":\\"%s\\"}", batch_json, broker, login, server);
         int res = PostJsonToApi("/api/mt5/deals", payload);
         if(res == 200)
         {
            for(int b = 0; b < batch_count; b++) MarkDealSynced(batch_tickets[b]);
         }
         batch_json = "";
         batch_count = 0;
         ArrayFree(batch_tickets);
      }
   }

   if(batch_count > 0)
   {
      string payload = StringFormat("{\\"deals\\":[%s],\\"broker\\":\\"%s\\",\\"account_number\\":\\"%d\\",\\"server\\":\\"%s\\"}", batch_json, broker, login, server);
      int res = PostJsonToApi("/api/mt5/deals", payload);
      if(res == 200)
      {
         for(int b = 0; b < batch_count; b++) MarkDealSynced(batch_tickets[b]);
      }
   }
}

//+------------------------------------------------------------------+
//| Expert initialization function                                   |
//+------------------------------------------------------------------+
int OnInit()
{
   Print("====================================================================");
   Print("  Sid's Trading Journal Connector (Read-Only EA) Initialized");
   PrintFormat("  Target Local API: %s", InpApiBaseUrl);
   PrintFormat("  Connected MT5 Account: #%d (%s - %s)", AccountInfoInteger(ACCOUNT_LOGIN), AccountInfoString(ACCOUNT_COMPANY), AccountInfoString(ACCOUNT_SERVER));
   Print("====================================================================");

   SendAccountData();
   SendOpenPositions();

   datetime to_time = TimeCurrent() + 86400;
   datetime from_time = TimeCurrent() - (InpHistoryInitialDays * 86400);
   SyncDealsHistory(from_time, to_time);

   EventSetTimer(InpTimerSeconds);

   return(INIT_SUCCEEDED);
}

//+------------------------------------------------------------------+
//| Expert deinitialization function                                 |
//+------------------------------------------------------------------+
void OnDeinit(const int reason)
{
   EventKillTimer();
   Print("Sid's Trading Journal Connector removed.");
}

//+------------------------------------------------------------------+
//| Instant Real-Time Trade Transaction Event Hook                   |
//+------------------------------------------------------------------+
void OnTradeTransaction(const MqlTradeTransaction& trans,
                        const MqlTradeRequest& request,
                        const MqlTradeResult& result)
{
   if(trans.type == TRADE_TRANSACTION_DEAL_ADD)
   {
      ulong deal_ticket = trans.deal;
      if(deal_ticket > 0 && HistoryDealSelect(deal_ticket))
      {
         long entry_type = HistoryDealGetInteger(deal_ticket, DEAL_ENTRY);
         if(entry_type == DEAL_ENTRY_OUT || entry_type == DEAL_ENTRY_INOUT || entry_type == DEAL_ENTRY_OUT_BY)
         {
            SendDealToJournal(deal_ticket);
            SendAccountData();
            SendOpenPositions();
         }
      }
   }
}

//+------------------------------------------------------------------+
//| Periodic Timer Hook: Fallback polling & open position stream     |
//+------------------------------------------------------------------+
void OnTimer()
{
   datetime now = TimeCurrent();

   datetime from_time = now - 60;
   SyncDealsHistory(from_time, now + 10);

   SendOpenPositions();

   if(now - g_last_account_sync >= 5)
   {
      SendAccountData();
   }
}
`;
}
