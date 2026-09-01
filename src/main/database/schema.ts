export const INITIAL_SCHEMA = `
-- PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS profile (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  timezone TEXT DEFAULT 'UTC',
  currency TEXT DEFAULT 'USD',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS mt5_connections (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  account_number TEXT,
  broker TEXT,
  server TEXT,
  connection_type TEXT DEFAULT 'mock', -- 'mock', 'local_bridge', 'socket'
  status TEXT DEFAULT 'NOT CONFIGURED', -- 'CONNECTED', 'DISCONNECTED', 'SYNCING', 'ERROR', 'NOT CONFIGURED', 'DEVELOPMENT MODE'
  last_sync_time TEXT,
  last_sync_result TEXT,
  auto_sync_enabled INTEGER DEFAULT 0,
  sync_interval_minutes INTEGER DEFAULT 5,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  broker TEXT,
  account_number TEXT,
  currency TEXT DEFAULT 'USD',
  initial_balance REAL DEFAULT 0,
  current_balance REAL DEFAULT 0,
  equity REAL DEFAULT 0,
  mt5_connection_id TEXT,
  is_active INTEGER DEFAULT 1,
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY(mt5_connection_id) REFERENCES mt5_connections(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS funded_accounts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  prop_firm_name TEXT NOT NULL,
  account_number TEXT,
  account_size REAL NOT NULL,
  currency TEXT DEFAULT 'USD',
  mt5_connection_id TEXT,
  status TEXT DEFAULT 'evaluation',
  notes TEXT,
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY(mt5_connection_id) REFERENCES mt5_connections(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS funded_phases (
  id TEXT PRIMARY KEY,
  funded_account_id TEXT NOT NULL,
  name TEXT NOT NULL,
  phase_type TEXT NOT NULL, -- 'challenge', 'verification', 'funded', 'custom'
  starting_balance REAL NOT NULL,
  account_size REAL NOT NULL,
  account_number TEXT,
  profit_target_amount REAL,
  profit_target_percent REAL,
  max_daily_loss_amount REAL,
  max_daily_loss_percent REAL,
  max_overall_loss_amount REAL,
  max_overall_loss_percent REAL,
  min_trading_days INTEGER DEFAULT 0,
  time_limit_days INTEGER,
  start_date TEXT,
  end_date TEXT,
  mt5_connection_id TEXT,
  status TEXT DEFAULT 'active', -- 'active', 'passed', 'failed', 'archived'
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY(funded_account_id) REFERENCES funded_accounts(id) ON DELETE CASCADE,
  FOREIGN KEY(mt5_connection_id) REFERENCES mt5_connections(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS strategies (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS strategy_rules (
  id TEXT PRIMARY KEY,
  strategy_id TEXT NOT NULL,
  rule_text TEXT NOT NULL,
  rule_order INTEGER NOT NULL,
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY(strategy_id) REFERENCES strategies(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS trades (
  id TEXT PRIMARY KEY,
  account_id TEXT,
  funded_phase_id TEXT,
  mt5_connection_id TEXT,
  mt5_account_number TEXT,
  mt5_broker TEXT,
  mt5_server TEXT,
  mt5_position_id TEXT,
  mt5_deal_id TEXT,
  mt5_order_id TEXT,
  mt5_magic INTEGER,
  mt5_comment TEXT,
  symbol TEXT NOT NULL,
  direction TEXT NOT NULL, -- 'BUY' or 'SELL'
  volume REAL NOT NULL,
  entry_price REAL NOT NULL,
  exit_price REAL NOT NULL,
  open_time TEXT NOT NULL,
  close_time TEXT NOT NULL,
  stop_loss REAL,
  take_profit REAL,
  gross_profit REAL NOT NULL,
  commission REAL DEFAULT 0,
  swap REAL DEFAULT 0,
  net_pnl REAL NOT NULL,
  is_mock INTEGER DEFAULT 0,
  -- Journal Overrides & Details
  manual_entry_price REAL,
  manual_exit_price REAL,
  manual_volume REAL,
  manual_stop_loss REAL,
  manual_take_profit REAL,
  initial_risk_amount REAL,
  r_multiple REAL,
  strategy_id TEXT,
  review_status TEXT DEFAULT 'unreviewed', -- 'unreviewed', 'reviewed'
  session TEXT, -- 'Asian', 'London', 'New York', 'Custom'
  setup TEXT,
  entry_reason TEXT,
  exit_reason TEXT,
  market_condition TEXT,
  trade_quality INTEGER DEFAULT 0, -- 1 to 5
  emotion_before TEXT,
  emotion_during TEXT,
  emotion_after TEXT,
  confidence INTEGER, -- 1 to 10
  discipline INTEGER, -- 1 to 10
  what_went_well TEXT,
  what_went_wrong TEXT,
  lesson_learned TEXT,
  notes TEXT,
  reviewed_at TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY(account_id) REFERENCES accounts(id) ON DELETE CASCADE,
  FOREIGN KEY(funded_phase_id) REFERENCES funded_phases(id) ON DELETE CASCADE,
  FOREIGN KEY(strategy_id) REFERENCES strategies(id) ON DELETE SET NULL,
  FOREIGN KEY(mt5_connection_id) REFERENCES mt5_connections(id) ON DELETE SET NULL
);

-- Historical snapshot of rules followed per trade
CREATE TABLE IF NOT EXISTS trade_rule_results (
  id TEXT PRIMARY KEY,
  trade_id TEXT NOT NULL,
  strategy_id TEXT NOT NULL,
  strategy_rule_id TEXT,
  rule_text_snapshot TEXT NOT NULL,
  rule_order_snapshot INTEGER NOT NULL,
  followed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY(trade_id) REFERENCES trades(id) ON DELETE CASCADE
);

-- Multi-Timeframe Trade Screenshots (HTF, Entry, Outcome, Custom)
CREATE TABLE IF NOT EXISTS trade_screenshots (
  id TEXT PRIMARY KEY,
  trade_id TEXT NOT NULL,
  filename TEXT NOT NULL,
  relative_path TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  mime_type TEXT NOT NULL,
  timeframe_tag TEXT DEFAULT 'entry', -- 'htf', 'entry', 'outcome', 'custom'
  caption TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY(trade_id) REFERENCES trades(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tags (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  color TEXT DEFAULT '#38bdf8',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS trade_tags (
  trade_id TEXT NOT NULL,
  tag_id TEXT NOT NULL,
  PRIMARY KEY (trade_id, tag_id),
  FOREIGN KEY(trade_id) REFERENCES trades(id) ON DELETE CASCADE,
  FOREIGN KEY(tag_id) REFERENCES tags(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS mistakes (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS trade_mistakes (
  trade_id TEXT NOT NULL,
  mistake_id TEXT NOT NULL,
  PRIMARY KEY (trade_id, mistake_id),
  FOREIGN KEY(trade_id) REFERENCES trades(id) ON DELETE CASCADE,
  FOREIGN KEY(mistake_id) REFERENCES mistakes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS daily_reviews (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  account_id TEXT,
  funded_phase_id TEXT,
  what_went_well TEXT,
  what_to_improve TEXT,
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  UNIQUE(date, account_id, funded_phase_id)
);

CREATE TABLE IF NOT EXISTS sync_records (
  id TEXT PRIMARY KEY,
  mt5_connection_id TEXT NOT NULL,
  account_name TEXT,
  account_number TEXT,
  server TEXT,
  timestamp TEXT DEFAULT (datetime('now')),
  status TEXT NOT NULL,
  trades_fetched INTEGER DEFAULT 0,
  trades_imported INTEGER DEFAULT 0,
  duplicates_skipped INTEGER DEFAULT 0,
  duration_ms INTEGER DEFAULT 0,
  error_message TEXT,
  FOREIGN KEY(mt5_connection_id) REFERENCES mt5_connections(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_profile_details (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT 'Sid',
  age INTEGER,
  birth_date TEXT,
  education TEXT,
  bio TEXT,
  philosophy TEXT,
  avatar_url TEXT,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS profile_achievements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL, -- 'Trading', 'Education', 'Personal', 'Fitness', 'Milestone'
  date_achieved TEXT,
  description TEXT,
  badge_color TEXT DEFAULT '#38bdf8',
  icon_name TEXT DEFAULT 'Award',
  is_pinned INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS profile_goals (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  tier TEXT NOT NULL, -- 'lifetime', 'yearly', 'monthly', 'daily'
  year INTEGER,
  month INTEGER,
  target_date TEXT,
  progress INTEGER DEFAULT 0, -- 0-100%
  status TEXT DEFAULT 'active', -- 'active', 'completed', 'archived'
  category TEXT DEFAULT 'Trading',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS profile_habits (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT DEFAULT 'Trading Habit', -- 'Trading', 'Health', 'Learning', 'Mindset'
  frequency TEXT DEFAULT 'daily',
  streak_count INTEGER DEFAULT 0,
  best_streak INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS habit_logs (
  id TEXT PRIMARY KEY,
  habit_id TEXT NOT NULL,
  date TEXT NOT NULL, -- 'YYYY-MM-DD'
  completed INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(habit_id, date),
  FOREIGN KEY(habit_id) REFERENCES profile_habits(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT DEFAULT 'General', -- 'Market Strategy', 'Psychology', 'Risk Management', 'Daily Plan', 'General', 'Trade Review'
  color TEXT DEFAULT '#38bdf8',
  is_pinned INTEGER DEFAULT 0,
  pinned_at TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Indexes for lightning fast queries
CREATE INDEX IF NOT EXISTS idx_trades_account ON trades(account_id);
CREATE INDEX IF NOT EXISTS idx_trades_funded_phase ON trades(funded_phase_id);
CREATE INDEX IF NOT EXISTS idx_trades_close_time ON trades(close_time);
CREATE INDEX IF NOT EXISTS idx_trades_symbol ON trades(symbol);
CREATE INDEX IF NOT EXISTS idx_trades_strategy ON trades(strategy_id);
CREATE INDEX IF NOT EXISTS idx_trades_mt5_deal ON trades(mt5_deal_id, account_id, funded_phase_id);
CREATE INDEX IF NOT EXISTS idx_trades_mt5_pos ON trades(mt5_position_id, account_id, funded_phase_id);
CREATE INDEX IF NOT EXISTS idx_rule_results_trade ON trade_rule_results(trade_id);
CREATE INDEX IF NOT EXISTS idx_strategy_rules_strategy ON strategy_rules(strategy_id, rule_order);
CREATE INDEX IF NOT EXISTS idx_goals_tier ON profile_goals(tier);
CREATE INDEX IF NOT EXISTS idx_habits_active ON profile_habits(is_active);
CREATE INDEX IF NOT EXISTS idx_habit_logs_date ON habit_logs(date);
CREATE INDEX IF NOT EXISTS idx_notes_pinned ON notes(is_pinned, pinned_at DESC);
CREATE INDEX IF NOT EXISTS idx_notes_updated ON notes(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_screenshots_trade ON trade_screenshots(trade_id, timeframe_tag);
`;

export const SEED_DATA_SQL = `
INSERT OR IGNORE INTO settings (key, value) VALUES 
('app_title', 'Sid''s Trading Journal'),
('currency', 'USD'),
('timezone', 'UTC'),
('auto_sync_interval', '5'),
('session_asian', '00:00-08:00'),
('session_london', '08:00-16:00'),
('session_ny', '13:00-21:00');

INSERT OR IGNORE INTO profile (id, name, timezone, currency) VALUES 
('default_user', 'Sid', 'UTC', 'USD');

INSERT OR IGNORE INTO user_profile_details (id, name, age, birth_date, education, bio, philosophy) VALUES 
('sid_profile', 'Sid', 23, '2003-05-14', 'B.Tech / Quantitative Trading & Computer Science', 'Disciplined prop & personal trader dedicated to systematic execution, risk mastery, and relentless self-improvement.', 'Giving up is not in the blood sir, it''s not in the blood 🕊️');

INSERT OR IGNORE INTO profile_achievements (id, title, category, date_achieved, description, badge_color, icon_name, is_pinned) VALUES 
('ach_prop_pass', 'Funded Trader Certification', 'Trading', '2025-11-15', 'Passed Prop Firm Evaluation Phase 1 & Phase 2 with strict adherence to 0.5% risk management.', '#10b981', 'ShieldCheck', 1),
('ach_edge_mastery', 'A+ Strategy Playbook Mastery', 'Trading', '2025-12-20', 'Maintained 70%+ winrate and 2.5+ Profit Factor over 50 consecutive journaled executions.', '#38bdf8', 'TrendingUp', 1),
('ach_degree', 'Engineering & Tech Degree', 'Education', '2025-06-30', 'Completed higher education with strong analytical, mathematical, and algorithmic reasoning foundation.', '#a855f7', 'GraduationCap', 1),
('ach_discipline_streak', 'Iron Mindset (60-Day Discipline)', 'Personal', '2026-01-10', 'Executed 60 trading days with zero revenge trades, zero FOMO entries, and 100% daily reviews.', '#f59e0b', 'Flame', 1);

INSERT OR IGNORE INTO profile_goals (id, title, description, tier, year, month, target_date, progress, status, category) VALUES 
('goal_life_1', 'Manage $1,000,000+ Trading Portfolio', 'Scale across personal accounts and top-tier funded prop allocations with tight risk control.', 'lifetime', NULL, NULL, NULL, 35, 'active', 'Trading'),
('goal_life_2', 'Complete Financial Freedom & Family Legacy', 'Achieve lasting financial independence and empower aspiring traders with systematic education.', 'lifetime', NULL, NULL, NULL, 30, 'active', 'Personal'),
('goal_life_3', 'Master High-Performance Trading Psychology', 'Achieve effortless emotional detachment, unshakeable patience, and supreme discipline.', 'lifetime', NULL, NULL, NULL, 50, 'active', 'Mindset'),
('goal_year_1', 'Pass 3 x 200k Funded Prop Accounts', 'Target consistent 4-6% monthly returns with max drawdown kept under 3%.', 'yearly', 2026, NULL, '2026-12-31', 65, 'active', 'Trading'),
('goal_year_2', 'Read 12 Elite Trading & Psychology Books', 'One deep-dive book per month on cognitive bias, probabilistic thinking, and peak performance.', 'yearly', 2026, NULL, '2026-12-31', 50, 'active', 'Learning'),
('goal_year_3', 'Maintain 3:1 Average Reward-to-Risk Ratio', 'Cut losers ruthlessly at predefined SL and trail runners into high timeframe liquidity.', 'yearly', 2026, NULL, '2026-12-31', 70, 'active', 'Trading'),
('goal_month_1', 'Zero Rule Breaches for 30 Consecutive Days', 'Execute 100% according to playbook checklist rules without exception.', 'monthly', 2026, 8, '2026-08-31', 80, 'active', 'Mindset'),
('goal_month_2', '100% Daily Post-Session Reviews', 'Complete daily review notes and trade tagging on every single trading day.', 'monthly', 2026, 8, '2026-08-31', 85, 'active', 'Trading'),
('goal_daily_1', 'Pre-Market Macro & News Analysis', 'Review economic calendar and key session liquidity pools before placing any trade.', 'daily', NULL, NULL, NULL, 100, 'active', 'Trading'),
('goal_daily_2', 'Strict Risk Cap of Max 1% Total Exposure', 'Never risk more than predefined stop loss limit on any session.', 'daily', NULL, NULL, NULL, 100, 'active', 'Trading');

INSERT OR IGNORE INTO profile_habits (id, title, category, frequency, streak_count, best_streak, is_active, sort_order) VALUES 
('habit_news_prep', 'Pre-market Prep & News Check', 'Trading', 'daily', 7, 14, 1, 1),
('habit_risk_control', 'Strict 0.5% - 1% Risk Adherence', 'Trading', 'daily', 12, 28, 1, 2),
('habit_journal_review', 'Daily Trade Journaling & Tags', 'Trading', 'daily', 9, 21, 1, 3),
('habit_workout', 'Physical Fitness / Gym Routine', 'Health', 'daily', 5, 30, 1, 4),
('habit_reading', 'Read 15 Pages & Psychology Reflection', 'Mindset', 'daily', 8, 25, 1, 5);

INSERT OR IGNORE INTO notes (id, title, content, category, color, is_pinned, pinned_at) VALUES 
('note_preflight_rules', 'Rule of 3: Daily Trading Pre-Flight Checklist', '1. Max 2 trades per session.\n2. Stop trading immediately after 2 consecutive losses.\n3. Daily risk ceiling is capped at 1% of total portfolio.\n4. Never enter without predefined Take Profit and Stop Loss levels in MT5.\n5. If market conditions are choppy or high-impact news is due within 15 mins, stay in cash.', 'Risk Management', '#f59e0b', 1, '2026-01-01 09:00:00'),
('note_london_playbook', 'High Probability London Open Playbook', '• Liquidity Sweep: Look for Asian session liquidity sweep (high/low) between 07:30 - 08:30 UTC.\n• Market Structure Shift: Wait for 5-minute MSS with displacement candle.\n• Entry Trigger: Enter at Fair Value Gap (FVG) or optimal trade entry (0.618 - 0.705 Fib retracement).\n• Target: Opposite session high/low or next major liquidity pool.', 'Market Strategy', '#38bdf8', 1, '2026-01-02 09:00:00'),
('note_psychology_mantras', 'Trading Psychology & Detachment Mantras', '• Trading is a game of probabilities, not certainties.\n• Each trade is just 1 of the next 1,000 independent trades.\n• Accept risk completely before clicking buy or sell.\n• A loss within strategy rules is a successful execution, not a failure.\n• Giving up is not in the blood sir, it''s not in the blood! 🕊️', 'Psychology', '#10b981', 1, '2026-01-03 09:00:00');

INSERT OR IGNORE INTO tags (id, name, color) VALUES
('tag_a_plus', 'A+ Setup', '#10b981'),
('tag_london', 'London Open', '#6366f1'),
('tag_ny', 'NY Session', '#8b5cf6'),
('tag_gold', 'Gold Play', '#f59e0b'),
('tag_fomo', 'FOMO', '#ef4444'),
('tag_high_conf', 'High Confidence', '#06b6d4'),
('tag_low_conf', 'Low Confidence', '#64748b'),
('tag_news', 'News Reaction', '#ec4899'),
('tag_perfect', 'Perfect Execution', '#22c55e');

INSERT OR IGNORE INTO mistakes (id, name) VALUES
('mistake_fomo', 'FOMO'),
('mistake_revenge', 'Revenge Trade'),
('mistake_overtrading', 'Overtrading'),
('mistake_early_entry', 'Early Entry'),
('mistake_late_entry', 'Late Entry'),
('mistake_moved_stop', 'Moved Stop Loss'),
('mistake_increased_risk', 'Increased Risk / Overleveraged'),
('mistake_broke_rules', 'Broke Strategy Rules'),
('mistake_exited_early', 'Exited Early'),
('mistake_held_loss', 'Held Loss Too Long'),
('mistake_news', 'Traded During News'),
('mistake_no_setup', 'No Clear Setup');
`;

