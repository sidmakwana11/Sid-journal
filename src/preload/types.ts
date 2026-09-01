import { PersonalAccount, FundedAccount, FundedPhase, PropAccountStatus } from '../main/database/repositories/account-repo';
import { Strategy, StrategyRule } from '../main/database/repositories/strategy-repo';
import { Trade, TradeFilters, TradeOverviewStats } from '../main/database/repositories/trade-repo';
import { TradeScreenshot } from '../main/database/repositories/screenshot-repo';
import { TradeRuleResult } from '../main/database/repositories/rule-result-repo';
import { Tag, Mistake } from '../main/database/repositories/tag-repo';
import { DailyReview } from '../main/database/repositories/daily-review-repo';
import { SettingsRepository, MT5Connection } from '../main/database/repositories/settings-repo';
import { UserProfile, ProfileAchievement, ProfileGoal, ProfileHabit, HabitLog } from '../main/database/repositories/profile-repo';
import { Note } from '../main/database/repositories/notes-repo';
import { MT5SyncResult, MT5StatusResponse, MT5PositionPayload, MT5SyncLog } from '../main/mt5/types';

export interface MT5ServerItem {
  server: string;
  broker: string;
  category: 'Prop Firm' | 'Forex Broker' | 'Crypto / Multi-Asset' | 'Custom';
  type: 'live' | 'demo' | 'eval';
  description?: string;
}

export type {
  PersonalAccount,
  FundedAccount,
  FundedPhase,
  PropAccountStatus,
  Strategy,
  StrategyRule,
  Trade,
  TradeFilters,
  TradeOverviewStats,
  TradeScreenshot,
  TradeRuleResult,
  Tag,
  Mistake,
  DailyReview,
  MT5Connection,
  MT5SyncResult,
  MT5StatusResponse,
  MT5PositionPayload,
  MT5SyncLog,
  UserProfile,
  ProfileAchievement,
  ProfileGoal,
  ProfileHabit,
  HabitLog,
  Note
};

export interface TradingJournalAPI {
  profile: {
    get: () => Promise<UserProfile>;
    getProfile: () => Promise<UserProfile>;
    update: (data: Partial<UserProfile>) => Promise<UserProfile>;
    getAchievements: () => Promise<ProfileAchievement[]>;
    createAchievement: (data: Partial<ProfileAchievement>) => Promise<ProfileAchievement>;
    updateAchievement: (id: string, data: Partial<ProfileAchievement>) => Promise<ProfileAchievement | null>;
    deleteAchievement: (id: string) => Promise<boolean>;
    getGoals: (tier?: string) => Promise<ProfileGoal[]>;
    createGoal: (data: Partial<ProfileGoal>) => Promise<ProfileGoal>;
    updateGoal: (id: string, data: Partial<ProfileGoal>) => Promise<ProfileGoal | null>;
    deleteGoal: (id: string) => Promise<boolean>;
    getHabits: (daysWindow?: number) => Promise<ProfileHabit[]>;
    createHabit: (data: Partial<ProfileHabit>) => Promise<ProfileHabit>;
    updateHabit: (id: string, data: Partial<ProfileHabit>) => Promise<ProfileHabit | null>;
    deleteHabit: (id: string) => Promise<boolean>;
    toggleHabitDate: (habitId: string, date: string) => Promise<{ completed: boolean; streak: number; bestStreak: number }>;
  };
  notes: {
    getAll: (filters?: { category?: string; search?: string; pinnedOnly?: boolean }) => Promise<Note[]>;
    getById: (id: string) => Promise<Note | null>;
    create: (data: { title: string; content: string; category?: string; color?: string; is_pinned?: boolean }) => Promise<Note>;
    update: (id: string, data: Partial<{ title: string; content: string; category: string; color: string; is_pinned: boolean }>) => Promise<Note>;
    delete: (id: string) => Promise<boolean>;
    togglePin: (id: string) => Promise<{ is_pinned: boolean; pinned_count: number }>;
  };
  accounts: {
    getPersonal: () => Promise<PersonalAccount[]>;
    createPersonal: (data: Partial<PersonalAccount>) => Promise<PersonalAccount>;
    updatePersonal: (id: string, data: Partial<PersonalAccount>) => Promise<PersonalAccount | null>;
    deletePersonal: (id: string) => Promise<boolean>;
  };
  funded: {
    getAccounts: () => Promise<FundedAccount[]>;
    createAccount: (data: Partial<FundedAccount>) => Promise<FundedAccount>;
    updateAccount: (id: string, data: Partial<FundedAccount>) => Promise<FundedAccount | null>;
    deleteAccount: (id: string) => Promise<boolean>;
    getPhases: (fundedAccountId?: string) => Promise<FundedPhase[]>;
    createPhase: (data: Partial<FundedPhase>) => Promise<FundedPhase>;
    updatePhase: (id: string, data: Partial<FundedPhase>) => Promise<FundedPhase | null>;
    deletePhase: (id: string) => Promise<boolean>;
  };
  strategies: {
    getAll: (filters?: TradeFilters) => Promise<Strategy[]>;
    getById: (id: string) => Promise<Strategy | null>;
    create: (name: string, description?: string, rules?: string[]) => Promise<Strategy>;
    update: (id: string, name: string, description: string, rules?: { id?: string; text: string }[]) => Promise<Strategy | null>;
    delete: (id: string) => Promise<boolean>;
    addRule: (strategyId: string, ruleText: string) => Promise<StrategyRule>;
    updateRule: (id: string, ruleText: string) => Promise<boolean>;
    deleteRule: (id: string) => Promise<boolean>;
    reorderRules: (strategyId: string, ruleIds: string[]) => Promise<boolean>;
  };
  trades: {
    getAll: (filters?: TradeFilters) => Promise<{ trades: Trade[]; total: number }>;
    getById: (id: string) => Promise<Trade | null>;
    getAdjacent: (tradeId: string, filters?: TradeFilters) => Promise<{ prevId: string | null; nextId: string | null }>;
    create: (data: Partial<Trade>, tags?: string[], mistakes?: string[]) => Promise<Trade>;
    updateJournal: (
      id: string,
      data: Partial<Trade>,
      tags?: string[],
      mistakes?: string[],
      ruleChecklist?: { strategyRuleId?: string; ruleText: string; ruleOrder: number; followed: boolean }[]
    ) => Promise<Trade | null>;
    delete: (id: string) => Promise<boolean>;
    getOverviewStats: (filters?: TradeFilters) => Promise<TradeOverviewStats>;
    getEquityCurve: (filters?: TradeFilters) => Promise<{ date: string; time: string; pnl: number; accumulated_pnl: number; r: number | null }[]>;
    getDailyPnL: (filters?: TradeFilters) => Promise<{ date: string; pnl: number; count: number; wins: number; losses: number }[]>;
    getSymbolStats: (filters?: TradeFilters) => Promise<any[]>;
    getDirectionStats: (filters?: TradeFilters) => Promise<any>;
    getSessionStats: (filters?: TradeFilters) => Promise<any[]>;
    getDayOfWeekStats: (filters?: TradeFilters) => Promise<any[]>;
    getMistakeStats: (filters?: TradeFilters) => Promise<any[]>;
  };
  analytics: {
    getEquityCurve: (filters?: TradeFilters) => Promise<{ date: string; time: string; pnl: number; accumulated_pnl: number; r: number | null }[]>;
  };
  screenshots: {
    get: (tradeId: string, timeframeTag?: string) => Promise<(TradeScreenshot & { dataUrl: string }) | null>;
    getAll: (tradeId: string) => Promise<(TradeScreenshot & { dataUrl: string })[]>;
    save: (tradeId: string, base64Data: string, filename: string, mimeType: string, timeframeTag?: string, caption?: string) => Promise<TradeScreenshot>;
    delete: (tradeId: string) => Promise<boolean>;
    deleteById: (screenshotId: string) => Promise<boolean>;
    update: (id: string, updates: { timeframeTag?: string; caption?: string; sortOrder?: number }) => Promise<boolean>;
  };
  tags: {
    getAll: () => Promise<Tag[]>;
    create: (name: string, color?: string) => Promise<Tag>;
  };
  mistakes: {
    getAll: () => Promise<Mistake[]>;
    create: (name: string) => Promise<Mistake>;
  };
  calendar: {
    getDailyReview: (date: string, accountId?: string, fundedPhaseId?: string) => Promise<DailyReview>;
    saveDailyReview: (date: string, data: { what_went_well?: string; what_to_improve?: string; notes?: string }, accountId?: string, fundedPhaseId?: string) => Promise<DailyReview>;
    getMonthlySummary: (year: number, month: number, accountId?: string, fundedPhaseId?: string) => Promise<any>;
  };
  mt5: {
    getServers: (query?: string) => Promise<MT5ServerItem[]>;
    verifyAndConnect: (params: {
      login: string;
      password: string;
      server: string;
      broker?: string;
      targetAccountId?: string;
      targetFundedAccountId?: string;
      targetFundedPhaseId?: string;
      isFunded?: boolean;
    }) => Promise<{
      success: boolean;
      connection: MT5Connection;
      accountInfo?: any;
      targetAccountId?: string;
      targetFundedAccountId?: string;
      targetFundedPhaseId?: string;
      tradesImported: number;
      message: string;
    }>;
    getConnections: () => Promise<MT5Connection[]>;
    createConnection: (data: Partial<MT5Connection>) => Promise<MT5Connection>;
    connectAccount: (data: { broker: string; accountNumber: string; server?: string; targetAccountId?: string; targetFundedPhaseId?: string }) => Promise<MT5Connection>;
    updateConnection: (id: string, data: Partial<MT5Connection>) => Promise<MT5Connection | null>;
    deleteConnection: (id: string) => Promise<boolean>;
    syncNow: (connectionId: string, accountId?: string, fundedPhaseId?: string) => Promise<MT5SyncResult>;
    getBridgeStatus: () => Promise<{ isRunning: boolean; port: number }>;
    getStatus: () => Promise<MT5StatusResponse>;
    getOpenPositions: () => Promise<MT5PositionPayload[]>;
    getScripts: (params: { broker?: string; accountNumber?: string; server?: string }) => Promise<{ pythonScript: string; mql5Script: string; bridgeUrl: string; port: number }>;
    importFile: (params: { filePath?: string; fileContent?: string; targetAccountId?: string; targetFundedPhaseId?: string }) => Promise<{ canceled?: boolean; success?: boolean; imported: number; skipped: number; total_found?: number; broker?: string; accountNumber?: string }>;
    testBridge: () => Promise<{ success: boolean; port: number; message: string; data?: any }>;
    getSyncLogs: (limit?: number) => Promise<MT5SyncLog[]>;
    clearSyncLogs: () => Promise<boolean>;
    onTradesSynced?: (callback: (data: { imported: number; skipped: number; accountId?: string; fundedPhaseId?: string }) => void) => () => void;
  };
  settings: {
    get: () => Promise<Record<string, string>>;
    set: (key: string, value: string) => Promise<boolean>;
  };
  backup: {
    export: () => Promise<{ canceled: boolean; path?: string; size?: number }>;
    import: () => Promise<{ canceled: boolean; success?: boolean; message?: string }>;
  };
  export: {
    csv: (type: 'trades' | 'journal', accountId?: string, fundedPhaseId?: string) => Promise<{ canceled?: boolean; success?: boolean; rowsCount?: number }>;
  };
  system: {
    getInfo: () => Promise<{
      appName: string;
      version: string;
      electronVersion: string;
      nodeVersion: string;
      dbPath: string;
      screenshotsDir: string;
      platform: string;
      isPackaged: boolean;
    }>;
  };
}

declare global {
  interface Window {
    tradingJournal: TradingJournalAPI;
  }
}
