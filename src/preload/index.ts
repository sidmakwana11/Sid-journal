import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../main/ipc/channels';
import { TradingJournalAPI } from './types';

const api: TradingJournalAPI = {
  profile: {
    get: () => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_GET),
    getProfile: () => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_GET),
    update: (data) => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_UPDATE, data),
    getAchievements: () => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_GET_ACHIEVEMENTS),
    createAchievement: (data) => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_CREATE_ACHIEVEMENT, data),
    updateAchievement: (id, data) => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_UPDATE_ACHIEVEMENT, { id, data }),
    deleteAchievement: (id) => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_DELETE_ACHIEVEMENT, id),
    getGoals: (tier) => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_GET_GOALS, tier),
    createGoal: (data) => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_CREATE_GOAL, data),
    updateGoal: (id, data) => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_UPDATE_GOAL, { id, data }),
    deleteGoal: (id) => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_DELETE_GOAL, id),
    getHabits: (daysWindow) => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_GET_HABITS, daysWindow),
    createHabit: (data) => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_CREATE_HABIT, data),
    updateHabit: (id, data) => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_UPDATE_HABIT, { id, data }),
    deleteHabit: (id) => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_DELETE_HABIT, id),
    toggleHabitDate: (habitId, date) => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_TOGGLE_HABIT_DATE, { habitId, date })
  },
  notes: {
    getAll: (filters) => ipcRenderer.invoke(IPC_CHANNELS.NOTES_GET_ALL, filters),
    getById: (id) => ipcRenderer.invoke(IPC_CHANNELS.NOTES_GET_BY_ID, id),
    create: (data) => ipcRenderer.invoke(IPC_CHANNELS.NOTES_CREATE, data),
    update: (id, data) => ipcRenderer.invoke(IPC_CHANNELS.NOTES_UPDATE, { id, data }),
    delete: (id) => ipcRenderer.invoke(IPC_CHANNELS.NOTES_DELETE, id),
    togglePin: (id) => ipcRenderer.invoke(IPC_CHANNELS.NOTES_TOGGLE_PIN, id)
  },
  accounts: {
    getPersonal: () => ipcRenderer.invoke(IPC_CHANNELS.ACCOUNTS_GET_PERSONAL),
    createPersonal: (data) => ipcRenderer.invoke(IPC_CHANNELS.ACCOUNTS_CREATE_PERSONAL, data),
    updatePersonal: (id, data) => ipcRenderer.invoke(IPC_CHANNELS.ACCOUNTS_UPDATE_PERSONAL, { id, data }),
    deletePersonal: (id) => ipcRenderer.invoke(IPC_CHANNELS.ACCOUNTS_DELETE_PERSONAL, id)
  },
  funded: {
    getAccounts: () => ipcRenderer.invoke(IPC_CHANNELS.FUNDED_GET_ACCOUNTS),
    createAccount: (data) => ipcRenderer.invoke(IPC_CHANNELS.FUNDED_CREATE_ACCOUNT, data),
    updateAccount: (id, data) => ipcRenderer.invoke(IPC_CHANNELS.FUNDED_UPDATE_ACCOUNT, { id, data }),
    deleteAccount: (id) => ipcRenderer.invoke(IPC_CHANNELS.FUNDED_DELETE_ACCOUNT, id),
    getPhases: (fundedAccountId) => ipcRenderer.invoke(IPC_CHANNELS.FUNDED_GET_PHASES, fundedAccountId),
    createPhase: (data) => ipcRenderer.invoke(IPC_CHANNELS.FUNDED_CREATE_PHASE, data),
    updatePhase: (id, data) => ipcRenderer.invoke(IPC_CHANNELS.FUNDED_UPDATE_PHASE, { id, data }),
    deletePhase: (id) => ipcRenderer.invoke(IPC_CHANNELS.FUNDED_DELETE_PHASE, id)
  },
  strategies: {
    getAll: (filters?: any) => ipcRenderer.invoke(IPC_CHANNELS.STRATEGIES_GET_ALL, filters),
    getById: (id) => ipcRenderer.invoke(IPC_CHANNELS.STRATEGIES_GET_BY_ID, id),
    create: (name, description, rules) => ipcRenderer.invoke(IPC_CHANNELS.STRATEGIES_CREATE, { name, description, rules }),
    update: (id, name, description, rules) => ipcRenderer.invoke(IPC_CHANNELS.STRATEGIES_UPDATE, { id, name, description, rules }),
    delete: (id) => ipcRenderer.invoke(IPC_CHANNELS.STRATEGIES_DELETE, id),
    addRule: (strategyId, ruleText) => ipcRenderer.invoke(IPC_CHANNELS.STRATEGIES_ADD_RULE, { strategyId, ruleText }),
    updateRule: (id, ruleText) => ipcRenderer.invoke(IPC_CHANNELS.STRATEGIES_UPDATE_RULE, { id, ruleText }),
    deleteRule: (id) => ipcRenderer.invoke(IPC_CHANNELS.STRATEGIES_DELETE_RULE, id),
    reorderRules: (strategyId, ruleIds) => ipcRenderer.invoke(IPC_CHANNELS.STRATEGIES_REORDER_RULES, { strategyId, ruleIds })
  },
  trades: {
    getAll: (filters) => ipcRenderer.invoke(IPC_CHANNELS.TRADES_GET_ALL, filters),
    getById: (id) => ipcRenderer.invoke(IPC_CHANNELS.TRADES_GET_BY_ID, id),
    getAdjacent: (tradeId, filters) => ipcRenderer.invoke(IPC_CHANNELS.TRADES_GET_ADJACENT, { tradeId, filters }),
    create: (data, tags, mistakes) => ipcRenderer.invoke(IPC_CHANNELS.TRADES_CREATE, { data, tags, mistakes }),
    updateJournal: (id, data, tags, mistakes, ruleChecklist) => 
      ipcRenderer.invoke(IPC_CHANNELS.TRADES_UPDATE_JOURNAL, { id, data, tags, mistakes, ruleChecklist }),
    delete: (id) => ipcRenderer.invoke(IPC_CHANNELS.TRADES_DELETE, id),
    getOverviewStats: (filters) => ipcRenderer.invoke(IPC_CHANNELS.TRADES_GET_OVERVIEW_STATS, filters),
    getEquityCurve: (filters) => ipcRenderer.invoke(IPC_CHANNELS.TRADES_GET_EQUITY_CURVE, filters),
    getDailyPnL: (filters) => ipcRenderer.invoke(IPC_CHANNELS.TRADES_GET_DAILY_PNL, filters),
    getSymbolStats: (filters) => ipcRenderer.invoke(IPC_CHANNELS.TRADES_GET_SYMBOL_STATS, filters),
    getDirectionStats: (filters) => ipcRenderer.invoke(IPC_CHANNELS.TRADES_GET_DIRECTION_STATS, filters),
    getSessionStats: (filters) => ipcRenderer.invoke(IPC_CHANNELS.TRADES_GET_SESSION_STATS, filters),
    getDayOfWeekStats: (filters) => ipcRenderer.invoke(IPC_CHANNELS.TRADES_GET_DAY_OF_WEEK_STATS, filters),
    getMistakeStats: (filters) => ipcRenderer.invoke(IPC_CHANNELS.TRADES_GET_MISTAKE_STATS, filters)
  },
  analytics: {
    getEquityCurve: (filters) => ipcRenderer.invoke(IPC_CHANNELS.TRADES_GET_EQUITY_CURVE, filters)
  },
  screenshots: {
    get: (tradeId, timeframeTag) => ipcRenderer.invoke(IPC_CHANNELS.SCREENSHOTS_GET, tradeId, timeframeTag),
    getAll: (tradeId) => ipcRenderer.invoke(IPC_CHANNELS.SCREENSHOTS_GET_ALL, tradeId),
    save: (tradeId, base64Data, filename, mimeType, timeframeTag, caption) => 
      ipcRenderer.invoke(IPC_CHANNELS.SCREENSHOTS_SAVE, { tradeId, base64Data, filename, mimeType, timeframeTag, caption }),
    delete: (tradeId) => ipcRenderer.invoke(IPC_CHANNELS.SCREENSHOTS_DELETE, tradeId),
    deleteById: (screenshotId) => ipcRenderer.invoke(IPC_CHANNELS.SCREENSHOTS_DELETE_BY_ID, screenshotId),
    update: (id, updates) => ipcRenderer.invoke(IPC_CHANNELS.SCREENSHOTS_UPDATE, { id, ...updates })
  },
  tags: {
    getAll: () => ipcRenderer.invoke(IPC_CHANNELS.TAGS_GET_ALL),
    create: (name, color) => ipcRenderer.invoke(IPC_CHANNELS.TAGS_CREATE, { name, color })
  },
  mistakes: {
    getAll: () => ipcRenderer.invoke(IPC_CHANNELS.MISTAKES_GET_ALL),
    create: (name) => ipcRenderer.invoke(IPC_CHANNELS.MISTAKES_CREATE, name)
  },
  calendar: {
    getDailyReview: (date, accountId, fundedPhaseId) => 
      ipcRenderer.invoke(IPC_CHANNELS.CALENDAR_GET_DAILY_REVIEW, { date, accountId, fundedPhaseId }),
    saveDailyReview: (date, data, accountId, fundedPhaseId) => 
      ipcRenderer.invoke(IPC_CHANNELS.CALENDAR_SAVE_DAILY_REVIEW, { date, data, accountId, fundedPhaseId }),
    getMonthlySummary: (year, month, accountId, fundedPhaseId) => 
      ipcRenderer.invoke(IPC_CHANNELS.CALENDAR_GET_MONTHLY_SUMMARY, { year, month, accountId, fundedPhaseId })
  },
  mt5: {
    getServers: (query) => ipcRenderer.invoke(IPC_CHANNELS.MT5_GET_SERVERS, query),
    verifyAndConnect: (params) => ipcRenderer.invoke(IPC_CHANNELS.MT5_VERIFY_AND_CONNECT, params),
    getConnections: () => ipcRenderer.invoke(IPC_CHANNELS.MT5_GET_CONNECTIONS),
    createConnection: (data) => ipcRenderer.invoke(IPC_CHANNELS.MT5_CREATE_CONNECTION, data),
    connectAccount: (data) => ipcRenderer.invoke(IPC_CHANNELS.MT5_CONNECT_ACCOUNT, data),
    updateConnection: (id, data) => ipcRenderer.invoke(IPC_CHANNELS.MT5_UPDATE_CONNECTION, { id, data }),
    deleteConnection: (id) => ipcRenderer.invoke(IPC_CHANNELS.MT5_DELETE_CONNECTION, id),
    syncNow: (connectionId, accountId, fundedPhaseId) => 
      ipcRenderer.invoke(IPC_CHANNELS.MT5_SYNC_NOW, { connectionId, accountId, fundedPhaseId }),
    getBridgeStatus: () => ipcRenderer.invoke(IPC_CHANNELS.MT5_GET_BRIDGE_STATUS),
    getStatus: () => ipcRenderer.invoke(IPC_CHANNELS.MT5_GET_STATUS),
    getOpenPositions: () => ipcRenderer.invoke(IPC_CHANNELS.MT5_GET_OPEN_POSITIONS),
    getScripts: (params) => ipcRenderer.invoke(IPC_CHANNELS.MT5_GET_SCRIPTS, params),
    importFile: (params) => ipcRenderer.invoke(IPC_CHANNELS.MT5_IMPORT_FILE, params),
    testBridge: () => ipcRenderer.invoke(IPC_CHANNELS.MT5_TEST_BRIDGE),
    getSyncLogs: (limit) => ipcRenderer.invoke(IPC_CHANNELS.MT5_GET_SYNC_LOGS, limit),
    clearSyncLogs: () => ipcRenderer.invoke(IPC_CHANNELS.MT5_CLEAR_SYNC_LOGS),
    onTradesSynced: (callback: (data: any) => void) => {
      const handler = (_event: any, data: any) => callback(data);
      ipcRenderer.on('mt5:realtime-sync', handler);
      return () => {
        ipcRenderer.removeListener('mt5:realtime-sync', handler);
      };
    }
  },
  settings: {
    get: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET),
    set: (key, value) => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SET, { key, value })
  },
  backup: {
    export: () => ipcRenderer.invoke(IPC_CHANNELS.BACKUP_EXPORT),
    import: () => ipcRenderer.invoke(IPC_CHANNELS.BACKUP_IMPORT)
  },
  export: {
    csv: (type, accountId, fundedPhaseId) => 
      ipcRenderer.invoke(IPC_CHANNELS.EXPORT_CSV, { type, accountId, fundedPhaseId })
  },
  system: {
    getInfo: () => ipcRenderer.invoke(IPC_CHANNELS.SYSTEM_GET_INFO)
  }
};

contextBridge.exposeInMainWorld('tradingJournal', api);
