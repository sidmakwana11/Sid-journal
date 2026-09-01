//+------------------------------------------------------------------+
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
input string InpApiBaseUrl          = "http://127.0.0.1:3847"; // Local Journal API URL (Default: 127.0.0.1:3847)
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
   string headers = "Content-Type: application/json\r\n";
   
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
      "{\"login\":%d,\"server\":\"%s\",\"broker\":\"%s\",\"currency\":\"%s\",\"balance\":%.2f,\"equity\":%.2f,\"margin\":%.2f,\"freeMargin\":%.2f,\"leverage\":%d}",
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
            "{\"position_id\":\"%d\",\"ticket\":\"%d\",\"symbol\":\"%s\",\"direction\":\"%s\",\"volume\":%.2f,\"price_open\":%.5f,\"price_current\":%.5f,\"stop_loss\":%.5f,\"take_profit\":%.5f,\"profit\":%.2f,\"swap\":%.2f,\"open_time\":\"%s\",\"magic\":%d,\"comment\":\"%s\",\"account_number\":\"%d\"}",
            pos_id, ticket, symbol, direction, volume, open_price, current_price, sl, tp, profit, swap,
            TimeToString((datetime)open_time, TIME_DATE|TIME_SECONDS), magic, comment, login
         );

         if(count > 0) positions_json += ",";
         positions_json += item;
         count++;
      }
   }

   string payload = StringFormat("{\"positions\":[%s],\"account_number\":\"%d\"}", positions_json, login);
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
   // Only closing deals (DEAL_ENTRY_OUT, DEAL_ENTRY_INOUT, DEAL_ENTRY_OUT_BY) represent completed trades
   if(entry_type != DEAL_ENTRY_OUT && entry_type != DEAL_ENTRY_INOUT && entry_type != DEAL_ENTRY_OUT_BY)
      return;

   string symbol = HistoryDealGetString(deal_ticket, DEAL_SYMBOL);
   long deal_type = HistoryDealGetInteger(deal_ticket, DEAL_TYPE);
   // In MT5 closing deal: if deal_type is SELL, the position closed was BUY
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

   // Find opening entry price, open time, direction, SL, and TP from position history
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
      
      // Look for orders associated with this position to extract SL / TP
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
      "{\"position_id\":\"%d\",\"deal_id\":\"%d\",\"order_id\":\"%d\",\"symbol\":\"%s\",\"direction\":\"%s\",\"volume\":%.2f,\"entry_price\":%.5f,\"exit_price\":%.5f,\"stop_loss\":%.5f,\"take_profit\":%.5f,\"gross_profit\":%.2f,\"commission\":%.2f,\"swap\":%.2f,\"net_pnl\":%.2f,\"open_time\":\"%s\",\"close_time\":\"%s\",\"magic\":%d,\"comment\":\"%s\",\"account_number\":\"%d\",\"broker\":\"%s\",\"server\":\"%s\"}",
      position_id, deal_ticket, order_id, symbol, dir, volume, entry_price, exit_price, sl, tp, profit, commission, swap, (profit + commission + swap),
      TimeToString(open_time, TIME_DATE|TIME_SECONDS), TimeToString((datetime)close_time, TIME_DATE|TIME_SECONDS), magic, comment, login, broker, server
   );

   string payload = StringFormat("{\"deals\":[%s],\"broker\":\"%s\",\"account_number\":\"%d\",\"server\":\"%s\"}", deal_json, broker, login, server);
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

      // Extract opening details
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
         "{\"position_id\":\"%d\",\"deal_id\":\"%d\",\"order_id\":\"%d\",\"symbol\":\"%s\",\"direction\":\"%s\",\"volume\":%.2f,\"entry_price\":%.5f,\"exit_price\":%.5f,\"stop_loss\":%.5f,\"take_profit\":%.5f,\"gross_profit\":%.2f,\"commission\":%.2f,\"swap\":%.2f,\"net_pnl\":%.2f,\"open_time\":\"%s\",\"close_time\":\"%s\",\"magic\":%d,\"comment\":\"%s\",\"account_number\":\"%d\",\"broker\":\"%s\",\"server\":\"%s\"}",
         position_id, deal_ticket, order_id, symbol, dir, volume, entry_price, exit_price, sl, tp, profit, commission, swap, (profit + commission + swap),
         TimeToString(open_time, TIME_DATE|TIME_SECONDS), TimeToString((datetime)close_time, TIME_DATE|TIME_SECONDS), magic, comment, login, broker, server
      );

      if(batch_count > 0) batch_json += ",";
      batch_json += item;

      ArrayResize(batch_tickets, batch_count + 1);
      batch_tickets[batch_count] = deal_ticket;
      batch_count++;

      // Send in batches of 50
      if(batch_count >= 50)
      {
         string payload = StringFormat("{\"deals\":[%s],\"broker\":\"%s\",\"account_number\":\"%d\",\"server\":\"%s\"}", batch_json, broker, login, server);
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

   // Send remaining batch
   if(batch_count > 0)
   {
      string payload = StringFormat("{\"deals\":[%s],\"broker\":\"%s\",\"account_number\":\"%d\",\"server\":\"%s\"}", batch_json, broker, login, server);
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

   // 1. Initial Account Sync
   SendAccountData();

   // 2. Initial Open Positions Sync
   SendOpenPositions();

   // 3. Initial Historical Deals Sync (last N days)
   datetime to_time = TimeCurrent() + 86400;
   datetime from_time = TimeCurrent() - (InpHistoryInitialDays * 86400);
   SyncDealsHistory(from_time, to_time);

   // 4. Set fallback timer for recurring heartbeat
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
   // Trigger immediately when a deal is added to history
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

   // Fallback check recent deals in the last 60 seconds
   datetime from_time = now - 60;
   SyncDealsHistory(from_time, now + 10);

   // Refresh open positions
   SendOpenPositions();

   // Refresh account balance and equity every 5 seconds
   if(now - g_last_account_sync >= 5)
   {
      SendAccountData();
   }
}
