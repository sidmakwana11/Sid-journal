import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { app } from 'electron';
import { INITIAL_SCHEMA, SEED_DATA_SQL } from './schema';

let dbInstance: Database.Database | null = null;
let currentDbPath: string = '';

export function getDatabasePath(): string {
  if (currentDbPath) return currentDbPath;
  
  let baseDir: string;
  try {
    if (app && typeof app.getPath === 'function') {
      baseDir = app.getPath('userData');
    } else {
      baseDir = path.join(process.cwd(), '.data');
    }
  } catch (e) {
    baseDir = path.join(process.cwd(), '.data');
  }

  if (!fs.existsSync(baseDir)) {
    fs.mkdirSync(baseDir, { recursive: true });
  }

  currentDbPath = path.join(baseDir, 'sids-trading-journal.db');
  return currentDbPath;
}

export function setCustomDatabasePath(customPath: string): void {
  if (dbInstance && dbInstance.open) {
    dbInstance.close();
    dbInstance = null;
  }
  currentDbPath = customPath;
}

export function getDatabase(): Database.Database {
  if (dbInstance && dbInstance.open) {
    return dbInstance;
  }

  const dbPath = getDatabasePath();
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  const db = new Database(dbPath, {
    // verbose: process.env.NODE_ENV === 'development' ? console.log : undefined
  });
  dbInstance = db;

  // Enable WAL mode for high concurrency and performance
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('synchronous = NORMAL');

  // Initialize schema & seeds
  db.exec(INITIAL_SCHEMA);
  db.exec(SEED_DATA_SQL);

  // Safe migrations for account_number & mt5_connection_id columns
  try { db.exec(`ALTER TABLE accounts ADD COLUMN account_number TEXT`); } catch {}
  try { db.exec(`ALTER TABLE funded_accounts ADD COLUMN account_number TEXT`); } catch {}
  try { db.exec(`ALTER TABLE funded_phases ADD COLUMN account_number TEXT`); } catch {}
  try { db.exec(`ALTER TABLE funded_accounts ADD COLUMN mt5_connection_id TEXT`); } catch {}
  try { db.exec(`ALTER TABLE funded_accounts ADD COLUMN status TEXT DEFAULT 'evaluation'`); } catch {}

  // Safe migrations for trades mt5 metadata columns
  try { db.exec(`ALTER TABLE trades ADD COLUMN mt5_account_number TEXT`); } catch {}
  try { db.exec(`ALTER TABLE trades ADD COLUMN mt5_broker TEXT`); } catch {}
  try { db.exec(`ALTER TABLE trades ADD COLUMN mt5_server TEXT`); } catch {}

  // Safe migrations for sync_records details
  try { db.exec(`ALTER TABLE sync_records ADD COLUMN account_name TEXT`); } catch {}
  try { db.exec(`ALTER TABLE sync_records ADD COLUMN account_number TEXT`); } catch {}
  try { db.exec(`ALTER TABLE sync_records ADD COLUMN server TEXT`); } catch {}
  try { db.exec(`ALTER TABLE sync_records ADD COLUMN trades_fetched INTEGER DEFAULT 0`); } catch {}
  try { db.exec(`ALTER TABLE sync_records ADD COLUMN duration_ms INTEGER DEFAULT 0`); } catch {}

  // Ensure high-performance isolation and duplicate lookup indexes exist
  try { db.exec(`CREATE INDEX IF NOT EXISTS idx_trades_mt5_deal ON trades(mt5_deal_id, account_id, funded_phase_id);`); } catch {}
  try { db.exec(`CREATE INDEX IF NOT EXISTS idx_trades_mt5_acc_num ON trades(mt5_account_number, mt5_server);`); } catch {}
  try { db.exec(`CREATE INDEX IF NOT EXISTS idx_sync_records_conn ON sync_records(mt5_connection_id, timestamp);`); } catch {}
  try { db.exec(`CREATE INDEX IF NOT EXISTS idx_screenshots_trade ON trade_screenshots(trade_id, timeframe_tag);`); } catch {}

  // Safe migration for multi-timeframe screenshots
  try {
    const tableInfo = db.pragma('table_info(trade_screenshots)') as Array<{ name: string }>;
    const colNames = tableInfo.map(c => c.name);
    
    if (!colNames.includes('timeframe_tag')) {
      try { db.exec(`ALTER TABLE trade_screenshots ADD COLUMN timeframe_tag TEXT DEFAULT 'entry'`); } catch {}
    }
    if (!colNames.includes('caption')) {
      try { db.exec(`ALTER TABLE trade_screenshots ADD COLUMN caption TEXT`); } catch {}
    }
    if (!colNames.includes('sort_order')) {
      try { db.exec(`ALTER TABLE trade_screenshots ADD COLUMN sort_order INTEGER DEFAULT 0`); } catch {}
    }

    const indexList = db.pragma('index_list(trade_screenshots)') as Array<{ name: string; unique: number; origin: string }>;
    const hasUniqueOnTradeId = indexList.some(idx => idx.unique === 1 && (idx.origin === 'u' || idx.name.includes('autoindex')));

    if (hasUniqueOnTradeId) {
      db.transaction(() => {
        db.exec(`
          CREATE TABLE IF NOT EXISTS trade_screenshots_new (
            id TEXT PRIMARY KEY,
            trade_id TEXT NOT NULL,
            filename TEXT NOT NULL,
            relative_path TEXT NOT NULL,
            file_size INTEGER NOT NULL,
            mime_type TEXT NOT NULL,
            timeframe_tag TEXT DEFAULT 'entry',
            caption TEXT,
            sort_order INTEGER DEFAULT 0,
            created_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY(trade_id) REFERENCES trades(id) ON DELETE CASCADE
          );
          
          INSERT OR IGNORE INTO trade_screenshots_new (id, trade_id, filename, relative_path, file_size, mime_type, timeframe_tag, caption, sort_order, created_at)
          SELECT id, trade_id, filename, relative_path, file_size, mime_type, 
                 COALESCE(timeframe_tag, 'entry'), caption, COALESCE(sort_order, 0), COALESCE(created_at, datetime('now'))
          FROM trade_screenshots;

          DROP TABLE trade_screenshots;
          ALTER TABLE trade_screenshots_new RENAME TO trade_screenshots;
          CREATE INDEX IF NOT EXISTS idx_screenshots_trade ON trade_screenshots(trade_id, timeframe_tag);
        `);
      })();
    }
  } catch (err) {
    console.warn('Screenshot migration notice:', err);
  }

  // Self-Healing Data Isolation: Clean up legacy cross-account leakage
  try {
    // 1. Delete duplicate misassigned trades where mt5_connection_id belongs to a funded account/phase
    db.exec(`
      DELETE FROM trades 
      WHERE account_id IS NOT NULL 
        AND mt5_connection_id IN (SELECT mt5_connection_id FROM funded_phases WHERE mt5_connection_id IS NOT NULL)
        AND mt5_deal_id IN (
          SELECT t2.mt5_deal_id FROM trades t2 
          WHERE t2.funded_phase_id IS NOT NULL AND t2.mt5_deal_id = trades.mt5_deal_id
        );
    `);

    // 2. Re-assign any remaining trades with funded mt5_connection_id to the appropriate funded phase
    db.exec(`
      UPDATE trades 
      SET funded_phase_id = (
        SELECT fp.id FROM funded_phases fp WHERE fp.mt5_connection_id = trades.mt5_connection_id LIMIT 1
      ),
      account_id = NULL
      WHERE mt5_connection_id IN (SELECT mt5_connection_id FROM funded_phases WHERE mt5_connection_id IS NOT NULL)
        AND (account_id IS NOT NULL OR funded_phase_id IS NULL);
    `);

    // 3. Re-assign personal trades with personal mt5_connection_id to the appropriate personal account
    db.exec(`
      UPDATE trades 
      SET account_id = (
        SELECT a.id FROM accounts a WHERE a.mt5_connection_id = trades.mt5_connection_id LIMIT 1
      ),
      funded_phase_id = NULL
      WHERE mt5_connection_id IN (SELECT mt5_connection_id FROM accounts WHERE mt5_connection_id IS NOT NULL)
        AND (funded_phase_id IS NOT NULL OR account_id IS NULL);
    `);

    // 4. Backfill MT5 metadata on legacy trades
    db.exec(`
      UPDATE trades 
      SET mt5_account_number = (SELECT mc.account_number FROM mt5_connections mc WHERE mc.id = trades.mt5_connection_id),
          mt5_broker = (SELECT mc.broker FROM mt5_connections mc WHERE mc.id = trades.mt5_connection_id),
          mt5_server = (SELECT mc.server FROM mt5_connections mc WHERE mc.id = trades.mt5_connection_id)
      WHERE trades.mt5_connection_id IS NOT NULL AND (trades.mt5_account_number IS NULL OR trades.mt5_account_number = '');
    `);

    // 5. Update live balances for personal accounts
    db.exec(`
      UPDATE accounts 
      SET current_balance = initial_balance + COALESCE((SELECT SUM(net_pnl) FROM trades WHERE account_id = accounts.id), 0),
          equity = initial_balance + COALESCE((SELECT SUM(net_pnl) FROM trades WHERE account_id = accounts.id), 0);
    `);
  } catch {}

  return db;
}

export function closeDatabase(): void {
  if (dbInstance && dbInstance.open) {
    dbInstance.close();
    dbInstance = null;
  }
}
