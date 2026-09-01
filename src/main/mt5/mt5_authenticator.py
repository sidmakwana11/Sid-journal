"""
Sid's Trading Journal - MT5 Direct Desktop Authenticator Script
Communicates directly with MetaTrader 5 terminal via MetaTrader5 Python package.
"""
import sys
import os
import json
import datetime

def find_terminal_paths():
    """Discover installed MetaTrader 5 terminal64.exe paths on Windows."""
    paths = []
    search_dirs = [
        os.environ.get("ProgramFiles", "C:\\Program Files"),
        os.environ.get("ProgramFiles(x86)", "C:\\Program Files (x86)"),
        os.path.join(os.environ.get("LOCALAPPDATA", ""), "Programs"),
        os.path.join(os.environ.get("APPDATA", ""), "MetaQuotes", "Terminal"),
    ]
    for base in search_dirs:
        if base and os.path.exists(base):
            try:
                for root, dirs, files in os.walk(base):
                    for f in files:
                        if f.lower() == "terminal64.exe":
                            full_p = os.path.join(root, f)
                            if full_p not in paths:
                                paths.append(full_p)
                    # Limit directory scan depth to 2 levels
                    if root.count(os.sep) - base.count(os.sep) >= 2:
                        dirs.clear()
            except Exception:
                pass
    return paths

def main():
    try:
        import MetaTrader5 as mt5
    except ImportError:
        print(json.dumps({
            "success": False,
            "error": "MODULE_NOT_FOUND",
            "message": "The 'MetaTrader5' Python package is not installed. Please run 'python -m pip install MetaTrader5 requests' to enable direct desktop authentication."
        }))
        sys.exit(0)

    try:
        raw_input = sys.stdin.read().strip()
        if not raw_input:
            print(json.dumps({
                "success": False,
                "error": "NO_PAYLOAD",
                "message": "No login credentials received."
            }))
            sys.exit(0)

        creds = json.loads(raw_input)
        acc_login = int(creds["login"])
        acc_pass = str(creds["password"])
        acc_server = str(creds["server"]).strip()

        # Step 1: Attempt MT5 initialization
        init_ok = False
        
        # 1a. If password is provided, try initializing with credentials
        if acc_pass:
            if mt5.initialize(login=acc_login, password=acc_pass, server=acc_server, timeout=15000):
                init_ok = True
        
        # 1b. If no password (or init with creds failed), connect to active/open terminal
        if not init_ok:
            if mt5.initialize(timeout=15000):
                init_ok = True
            else:
                discovered_paths = find_terminal_paths()
                for t_path in discovered_paths:
                    if acc_pass and mt5.initialize(path=t_path, login=acc_login, password=acc_pass, server=acc_server, timeout=15000):
                        init_ok = True
                        break
                    elif mt5.initialize(path=t_path, timeout=15000):
                        init_ok = True
                        break

        if not init_ok:
            last_err = mt5.last_error()
            print(json.dumps({
                "success": False,
                "error": "TERMINAL_INIT_FAILED",
                "errorCode": last_err[0],
                "message": f"Could not connect to MetaTrader 5 terminal: {last_err[1]} (Error {last_err[0]}). Please ensure MetaTrader 5 desktop is installed and currently open."
            }))
            sys.exit(0)

        # Step 2: Login check
        curr_acc = mt5.account_info()
        if curr_acc is None:
            last_err = mt5.last_error()
            print(json.dumps({
                "success": False,
                "error": "ACCOUNT_INFO_FAILED",
                "message": f"Connected to MT5 terminal but failed reading account info: {last_err[1]} (Error {last_err[0]})"
            }))
            sys.exit(0)

        # If terminal account does not match and password was provided, attempt explicit login
        if acc_login and str(curr_acc.login) != str(acc_login):
            if acc_pass:
                login_res = mt5.login(login=acc_login, password=acc_pass, server=acc_server, timeout=15000)
                if not login_res:
                    last_err = mt5.last_error()
                    err_code, err_desc = last_err[0], last_err[1]
                    user_msg = f"MT5 Authentication Failed (Code {err_code}: {err_desc})."
                    if err_code == -10003 or "auth" in str(err_desc).lower():
                        user_msg = f"Authentication Failed: Invalid Login ID #{acc_login}, Password, or Server '{acc_server}'. Please verify your credentials."
                    elif err_code == -10004 or "server" in str(err_desc).lower():
                        user_msg = f"Server '{acc_server}' not found or unreachable. Please verify server name."

                    print(json.dumps({
                        "success": False,
                        "error": "AUTH_FAILED",
                        "errorCode": err_code,
                        "message": user_msg
                    }))
                    sys.exit(0)
                curr_acc = mt5.account_info()
            else:
                print(json.dumps({
                    "success": False,
                    "error": "LOGIN_MISMATCH",
                    "message": f"MT5 terminal is active on Account #{curr_acc.login} (expected #{acc_login}). Please switch account in MT5 or re-connect."
                }))
                sys.exit(0)

        acc = curr_acc
        broker_name = acc.company or acc.server or "MT5 Broker"
        account_info = {
            "account_number": str(acc.login),
            "broker": broker_name,
            "server": acc.server,
            "currency": acc.currency,
            "balance": float(acc.balance),
            "equity": float(acc.equity),
            "profit": float(acc.profit),
            "margin": float(acc.margin),
            "margin_free": float(acc.margin_free),
            "leverage": int(acc.leverage)
        }

        # Step 4: Fetch closed trade history (past 365 days)
        # 2-day buffer for broker server timezones (e.g. UTC+2/3)
        from_date = datetime.datetime.now() - datetime.timedelta(days=365)
        to_date = datetime.datetime.now() + datetime.timedelta(days=2)
        deals = mt5.history_deals_get(from_date, to_date)
        trades_list = []

        if deals:
            positions_in = {}
            for d in deals:
                if d.entry == mt5.DEAL_ENTRY_IN:
                    positions_in[d.position_id] = {
                        "price": d.price,
                        "time": datetime.datetime.fromtimestamp(d.time).isoformat(),
                        "type": "BUY" if d.type == mt5.DEAL_TYPE_BUY else "SELL",
                        "magic": d.magic,
                        "comment": d.comment
                    }

            for d in deals:
                # Include closing deals (DEAL_ENTRY_OUT, INOUT, OUT_BY)
                if d.entry in (mt5.DEAL_ENTRY_OUT, mt5.DEAL_ENTRY_INOUT, mt5.DEAL_ENTRY_OUT_BY) or (d.entry != mt5.DEAL_ENTRY_IN and d.profit != 0 and d.type in (mt5.DEAL_TYPE_BUY, mt5.DEAL_TYPE_SELL)):
                    pos_in = positions_in.get(d.position_id, {})
                    entry_price = pos_in.get("price", d.price)
                    open_time = pos_in.get("time", datetime.datetime.fromtimestamp(d.time).isoformat())
                    
                    if "type" in pos_in:
                        direction = pos_in["type"]
                    else:
                        direction = "BUY" if d.type == mt5.DEAL_TYPE_SELL else "SELL"

                    trades_list.append({
                        "position_id": str(d.position_id),
                        "deal_id": str(d.ticket),
                        "order_id": str(d.order),
                        "symbol": d.symbol,
                        "direction": direction,
                        "volume": float(d.volume),
                        "entry_price": float(entry_price),
                        "exit_price": float(d.price),
                        "open_time": open_time,
                        "close_time": datetime.datetime.fromtimestamp(d.time).isoformat(),
                        "gross_profit": float(d.profit),
                        "commission": float(d.commission),
                        "swap": float(d.swap),
                        "net_pnl": float(d.profit + d.commission + d.swap),
                        "magic": d.magic or pos_in.get("magic", 0),
                        "comment": d.comment or pos_in.get("comment", ""),
                        "account_number": str(acc.login),
                        "broker_name": broker_name,
                        "server": acc.server
                    })

        print(json.dumps({
            "success": True,
            "account_info": account_info,
            "trades": trades_list,
            "message": f"Successfully authenticated MT5 Account #{acc.login} on {acc.server} ({broker_name})!"
        }))

    except Exception as ex:
        print(json.dumps({
            "success": False,
            "error": "PYTHON_EXEC_ERROR",
            "message": str(ex)
        }))

if __name__ == "__main__":
    main()
