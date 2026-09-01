export const IPC_CHANNELS = {
  // Accounts
  ACCOUNTS_GET_PERSONAL: 'accounts:get-personal',
  ACCOUNTS_CREATE_PERSONAL: 'accounts:create-personal',
  ACCOUNTS_UPDATE_PERSONAL: 'accounts:update-personal',
  ACCOUNTS_DELETE_PERSONAL: 'accounts:delete-personal',

  // Funded Accounts & Phases
  FUNDED_GET_ACCOUNTS: 'funded:get-accounts',
  FUNDED_CREATE_ACCOUNT: 'funded:create-account',
  FUNDED_UPDATE_ACCOUNT: 'funded:update-account',
  FUNDED_DELETE_ACCOUNT: 'funded:delete-account',
  FUNDED_GET_PHASES: 'funded:get-phases',
  FUNDED_CREATE_PHASE: 'funded:create-phase',
  FUNDED_UPDATE_PHASE: 'funded:update-phase',
  FUNDED_DELETE_PHASE: 'funded:delete-phase',

  // Strategies & Rules
  STRATEGIES_GET_ALL: 'strategies:get-all',
  STRATEGIES_GET_BY_ID: 'strategies:get-by-id',
  STRATEGIES_CREATE: 'strategies:create',
  STRATEGIES_UPDATE: 'strategies:update',
  STRATEGIES_DELETE: 'strategies:delete',
  STRATEGIES_ADD_RULE: 'strategies:add-rule',
  STRATEGIES_UPDATE_RULE: 'strategies:update-rule',
  STRATEGIES_DELETE_RULE: 'strategies:delete-rule',
  STRATEGIES_REORDER_RULES: 'strategies:reorder-rules',

  // Trades
  TRADES_GET_ALL: 'trades:get-all',
  TRADES_GET_BY_ID: 'trades:get-by-id',
  TRADES_GET_ADJACENT: 'trades:get-adjacent',
  TRADES_CREATE: 'trades:create',
  TRADES_UPDATE_JOURNAL: 'trades:update-journal',
  TRADES_DELETE: 'trades:delete',
  TRADES_GET_OVERVIEW_STATS: 'trades:get-overview-stats',
  TRADES_GET_EQUITY_CURVE: 'trades:get-equity-curve',
  TRADES_GET_DAILY_PNL: 'trades:get-daily-pnl',
  TRADES_GET_SYMBOL_STATS: 'trades:get-symbol-stats',
  TRADES_GET_DIRECTION_STATS: 'trades:get-direction-stats',
  TRADES_GET_SESSION_STATS: 'trades:get-session-stats',
  TRADES_GET_DAY_OF_WEEK_STATS: 'trades:get-day-of-week-stats',
  TRADES_GET_MISTAKE_STATS: 'trades:get-mistake-stats',

  // Screenshots
  SCREENSHOTS_GET: 'screenshots:get',
  SCREENSHOTS_GET_ALL: 'screenshots:get-all',
  SCREENSHOTS_SAVE: 'screenshots:save',
  SCREENSHOTS_DELETE: 'screenshots:delete',
  SCREENSHOTS_DELETE_BY_ID: 'screenshots:delete-by-id',
  SCREENSHOTS_UPDATE: 'screenshots:update',

  // Tags & Mistakes
  TAGS_GET_ALL: 'tags:get-all',
  TAGS_CREATE: 'tags:create',
  MISTAKES_GET_ALL: 'mistakes:get-all',
  MISTAKES_CREATE: 'mistakes:create',

  // Calendar & Reviews
  CALENDAR_GET_DAILY_REVIEW: 'calendar:get-daily-review',
  CALENDAR_SAVE_DAILY_REVIEW: 'calendar:save-daily-review',
  CALENDAR_GET_MONTHLY_SUMMARY: 'calendar:get-monthly-summary',

  // MT5 & Sync
  MT5_GET_SERVERS: 'mt5:get-servers',
  MT5_VERIFY_AND_CONNECT: 'mt5:verify-and-connect',
  MT5_GET_CONNECTIONS: 'mt5:get-connections',
  MT5_CREATE_CONNECTION: 'mt5:create-connection',
  MT5_CONNECT_ACCOUNT: 'mt5:connect-account',
  MT5_UPDATE_CONNECTION: 'mt5:update-connection',
  MT5_DELETE_CONNECTION: 'mt5:delete-connection',
  MT5_SYNC_NOW: 'mt5:sync-now',
  MT5_GET_BRIDGE_STATUS: 'mt5:get-bridge-status',
  MT5_GET_STATUS: 'mt5:get-status',
  MT5_GET_OPEN_POSITIONS: 'mt5:get-open-positions',
  MT5_GET_SCRIPTS: 'mt5:get-scripts',
  MT5_IMPORT_FILE: 'mt5:import-file',
  MT5_TEST_BRIDGE: 'mt5:test-bridge',
  MT5_GET_SYNC_LOGS: 'mt5:get-sync-logs',
  MT5_CLEAR_SYNC_LOGS: 'mt5:clear-sync-logs',

  // Profile, Achievements, Goals & Habits
  PROFILE_GET: 'profile:get',
  PROFILE_UPDATE: 'profile:update',
  PROFILE_GET_ACHIEVEMENTS: 'profile:get-achievements',
  PROFILE_CREATE_ACHIEVEMENT: 'profile:create-achievement',
  PROFILE_UPDATE_ACHIEVEMENT: 'profile:update-achievement',
  PROFILE_DELETE_ACHIEVEMENT: 'profile:delete-achievement',
  PROFILE_GET_GOALS: 'profile:get-goals',
  PROFILE_CREATE_GOAL: 'profile:create-goal',
  PROFILE_UPDATE_GOAL: 'profile:update-goal',
  PROFILE_DELETE_GOAL: 'profile:delete-goal',
  PROFILE_GET_HABITS: 'profile:get-habits',
  PROFILE_CREATE_HABIT: 'profile:create-habit',
  PROFILE_UPDATE_HABIT: 'profile:update-habit',
  PROFILE_DELETE_HABIT: 'profile:delete-habit',
  PROFILE_TOGGLE_HABIT_DATE: 'profile:toggle-habit-date',

  // Notes & Pinning
  NOTES_GET_ALL: 'notes:get-all',
  NOTES_GET_BY_ID: 'notes:get-by-id',
  NOTES_CREATE: 'notes:create',
  NOTES_UPDATE: 'notes:update',
  NOTES_DELETE: 'notes:delete',
  NOTES_TOGGLE_PIN: 'notes:toggle-pin',

  // Settings & System
  SETTINGS_GET: 'settings:get',
  SETTINGS_SET: 'settings:set',
  BACKUP_EXPORT: 'backup:export',
  BACKUP_IMPORT: 'backup:import',
  EXPORT_CSV: 'export:csv',
  DATABASE_RESET: 'database:reset',
  SYSTEM_GET_INFO: 'system:get-info'
} as const;
