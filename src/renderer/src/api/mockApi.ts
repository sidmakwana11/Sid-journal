import { 
  PersonalAccount, 
  FundedAccount, 
  FundedPhase, 
  Strategy, 
  Trade, 
  TradeFilters, 
  TradeOverviewStats, 
  DailyReview 
} from '../types';

const STORAGE_KEYS = {
  PERSONAL_ACCOUNTS: 'tj_mock_personal_accounts',
  FUNDED_ACCOUNTS: 'tj_mock_funded_accounts',
  FUNDED_PHASES: 'tj_mock_funded_phases',
  STRATEGIES: 'tj_mock_strategies',
  TRADES: 'tj_mock_trades',
  SETTINGS: 'tj_mock_settings',
  DAILY_REVIEWS: 'tj_mock_daily_reviews',
  TAGS: 'tj_mock_tags',
  MISTAKES: 'tj_mock_mistakes',
  MT5: 'tj_mock_mt5'
};

const getStored = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const setStored = <T>(key: string, data: T): void => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to save to localStorage:', e);
  }
};

// Seed initial demo data for browser environment
const initMockData = () => {
  if (!localStorage.getItem(STORAGE_KEYS.PERSONAL_ACCOUNTS)) {
    const initialPersonal: PersonalAccount[] = [
      {
        id: 'acc_demo_personal_1',
        name: 'IC Markets Raw Spread Live',
        broker: 'IC Markets',
        currency: 'USD',
        initial_balance: 10000,
        current_balance: 12450.50,
        equity: 12450.50,
        is_active: 1,
        net_pnl: 2450.50,
        win_rate: 68.4,
        trade_count: 19,
        notes: 'Main discretionary scalping account'
      }
    ];
    setStored(STORAGE_KEYS.PERSONAL_ACCOUNTS, initialPersonal);
  }

  if (!localStorage.getItem(STORAGE_KEYS.FUNDED_ACCOUNTS)) {
    const initialFunded: FundedAccount[] = [
      {
        id: 'fa_demo_ftmo_1',
        name: 'FTMO $100K Swing',
        prop_firm_name: 'FTMO',
        account_size: 100000,
        currency: 'USD',
        is_active: 1,
        notes: 'Swing trading evaluation'
      }
    ];
    setStored(STORAGE_KEYS.FUNDED_ACCOUNTS, initialFunded);

    const initialPhases: FundedPhase[] = [
      {
        id: 'phase_demo_1',
        funded_account_id: 'fa_demo_ftmo_1',
        name: 'Phase 1 - Challenge',
        phase_type: 'challenge',
        starting_balance: 100000,
        account_size: 100000,
        profit_target_amount: 10000,
        profit_target_percent: 10,
        max_daily_loss_amount: 5000,
        max_daily_loss_percent: 5,
        max_overall_loss_amount: 10000,
        max_overall_loss_percent: 10,
        min_trading_days: 4,
        status: 'active',
        current_balance: 104850,
        current_equity: 104850,
        net_pnl: 4850,
        profit_remaining: 5150,
        profit_progress_percent: 48.5,
        daily_loss_used: 650,
        daily_loss_remaining: 4350,
        max_loss_used: 1200,
        max_loss_remaining: 8800,
        trading_days: 6,
        total_trades: 12,
        win_rate: 75.0,
        profit_factor: 2.85
      }
    ];
    setStored(STORAGE_KEYS.FUNDED_PHASES, initialPhases);
  }

  if (!localStorage.getItem(STORAGE_KEYS.STRATEGIES)) {
    setStored(STORAGE_KEYS.STRATEGIES, [
      {
        id: 'strat_demo_1',
        name: 'London Liquidity Sweep',
        description: 'Sweep of Asian session high/low followed by MSS and FVG entry',
        is_active: 1,
        rules: [
          { id: 'r1', strategy_id: 'strat_demo_1', rule_text: 'Asian high/low clearly swept with rejection wick', rule_order: 1, is_active: 1 },
          { id: 'r2', strategy_id: 'strat_demo_1', rule_text: 'Market Structure Shift on 5M timeframe', rule_order: 2, is_active: 1 },
          { id: 'r3', strategy_id: 'strat_demo_1', rule_text: 'Entry inside Fair Value Gap with stop loss at swing point', rule_order: 3, is_active: 1 }
        ]
      }
    ]);
  }
};

export const createMockTradingJournalAPI = () => {
  initMockData();

  return {
    accounts: {
      getPersonal: async (): Promise<PersonalAccount[]> => {
        const accounts = getStored<PersonalAccount[]>(STORAGE_KEYS.PERSONAL_ACCOUNTS, []);
        const trades = getStored<Trade[]>(STORAGE_KEYS.TRADES, []);
        return accounts.map(a => {
          const accTrades = trades.filter(t => t.account_id === a.id || (!t.account_id && !t.funded_phase_id && t.mt5_connection_id === a.mt5_connection_id && a.mt5_connection_id));
          const pnl = accTrades.reduce((sum, t) => sum + (t.net_pnl || 0), 0);
          const wins = accTrades.filter(t => (t.net_pnl || 0) > 0);
          return {
            ...a,
            trade_count: accTrades.length,
            net_pnl: pnl,
            win_rate: accTrades.length > 0 ? (wins.length / accTrades.length) * 100 : 0,
            current_balance: Number(a.initial_balance) + pnl,
            equity: Number(a.initial_balance) + pnl
          };
        });
      },
      createPersonal: async (data: Partial<PersonalAccount>): Promise<PersonalAccount> => {
        console.log('[BrowserMockAPI] createPersonal called:', data);
        const accounts = getStored<PersonalAccount[]>(STORAGE_KEYS.PERSONAL_ACCOUNTS, []);
        const newAcc: PersonalAccount = {
          id: `acc_${Date.now()}`,
          name: data.name || 'Personal Account',
          broker: data.broker || 'Manual',
          currency: data.currency || 'USD',
          initial_balance: Number(data.initial_balance) || 0,
          current_balance: Number(data.initial_balance) || 0,
          equity: Number(data.initial_balance) || 0,
          is_active: 1,
          notes: data.notes || '',
          net_pnl: 0,
          win_rate: 0,
          trade_count: 0
        };
        accounts.unshift(newAcc);
        setStored(STORAGE_KEYS.PERSONAL_ACCOUNTS, accounts);
        return newAcc;
      },
      updatePersonal: async (id: string, data: Partial<PersonalAccount>): Promise<PersonalAccount | null> => {
        const accounts = getStored<PersonalAccount[]>(STORAGE_KEYS.PERSONAL_ACCOUNTS, []);
        const idx = accounts.findIndex(a => a.id === id);
        if (idx === -1) return null;
        accounts[idx] = { ...accounts[idx], ...data };
        setStored(STORAGE_KEYS.PERSONAL_ACCOUNTS, accounts);
        return accounts[idx];
      },
      deletePersonal: async (id: string): Promise<boolean> => {
        let accounts = getStored<PersonalAccount[]>(STORAGE_KEYS.PERSONAL_ACCOUNTS, []);
        accounts = accounts.filter(a => a.id !== id);
        setStored(STORAGE_KEYS.PERSONAL_ACCOUNTS, accounts);
        return true;
      }
    },
    funded: {
      getAccounts: async (): Promise<FundedAccount[]> => {
        const accounts = getStored<FundedAccount[]>(STORAGE_KEYS.FUNDED_ACCOUNTS, []);
        const phases = getStored<FundedPhase[]>(STORAGE_KEYS.FUNDED_PHASES, []);
        const trades = getStored<Trade[]>(STORAGE_KEYS.TRADES, []);
        return accounts.map(a => ({
          ...a,
          phases: phases.filter(p => p.funded_account_id === a.id).map(p => {
            const phTrades = trades.filter(t => t.funded_phase_id === p.id || (!t.funded_phase_id && !t.account_id && (t.mt5_connection_id === p.mt5_connection_id || t.mt5_connection_id === a.mt5_connection_id)));
            const pnl = phTrades.reduce((sum, t) => sum + (t.net_pnl || 0), 0);
            const wins = phTrades.filter(t => (t.net_pnl || 0) > 0);
            const startBal = Number(p.starting_balance || a.account_size || 100000);
            return {
              ...p,
              total_trades: phTrades.length,
              net_pnl: pnl,
              win_rate: phTrades.length > 0 ? (wins.length / phTrades.length) * 100 : 0,
              current_balance: startBal + pnl,
              current_equity: startBal + pnl
            };
          })
        }));
      },
      createAccount: async (data: any): Promise<FundedAccount> => {
        console.log('[BrowserMockAPI] createAccount called:', data);
        const accounts = getStored<FundedAccount[]>(STORAGE_KEYS.FUNDED_ACCOUNTS, []);
        const newId = `fa_${Date.now()}`;
        const accSize = Number(data.account_size) || 100000;
        const newAcc: FundedAccount = {
          id: newId,
          name: data.name || `${data.prop_firm_name || 'Prop Firm'} $${accSize}`,
          prop_firm_name: data.prop_firm_name || 'Prop Firm',
          account_number: data.account_number || undefined,
          account_size: accSize,
          currency: data.currency || 'USD',
          mt5_connection_id: data.mt5_connection_id || undefined,
          is_active: 1,
          notes: data.notes || '',
          phases: []
        };
        accounts.unshift(newAcc);
        setStored(STORAGE_KEYS.FUNDED_ACCOUNTS, accounts);

        // Auto create Phase 1 Challenge
        if (data.createDefaultPhase !== false) {
          const phases = getStored<FundedPhase[]>(STORAGE_KEYS.FUNDED_PHASES, []);
          const targetPct = data.profit_target_percent ?? 10;
          const dailyLossPct = data.max_daily_loss_percent ?? 5;
          const maxOverallLossPct = data.max_overall_loss_percent ?? 10;
          const minDays = data.min_trading_days ?? 4;

          const newPhase: FundedPhase = {
            id: `phase_${Date.now()}`,
            funded_account_id: newId,
            name: 'Phase 1 - Challenge',
            phase_type: 'challenge',
            starting_balance: accSize,
            account_size: accSize,
            account_number: data.account_number || undefined,
            mt5_connection_id: data.mt5_connection_id || undefined,
            profit_target_amount: (accSize * targetPct) / 100,
            profit_target_percent: targetPct,
            max_daily_loss_amount: (accSize * dailyLossPct) / 100,
            max_daily_loss_percent: dailyLossPct,
            max_overall_loss_amount: (accSize * maxOverallLossPct) / 100,
            max_overall_loss_percent: maxOverallLossPct,
            min_trading_days: minDays,
            time_limit_days: 60,
            status: 'active',
            current_balance: accSize,
            current_equity: accSize,
            net_pnl: 0,
            profit_remaining: (accSize * targetPct) / 100,
            profit_progress_percent: 0,
            daily_loss_used: 0,
            daily_loss_remaining: (accSize * dailyLossPct) / 100,
            max_loss_used: 0,
            max_loss_remaining: (accSize * maxOverallLossPct) / 100,
            trading_days: 0,
            total_trades: 0,
            win_rate: 0,
            profit_factor: 0
          };
          phases.push(newPhase);
          setStored(STORAGE_KEYS.FUNDED_PHASES, phases);
          newAcc.phases = [newPhase];
        }

        return newAcc;
      },
      updateAccount: async (id: string, data: Partial<FundedAccount>): Promise<FundedAccount | null> => {
        const accounts = getStored<FundedAccount[]>(STORAGE_KEYS.FUNDED_ACCOUNTS, []);
        const idx = accounts.findIndex(a => a.id === id);
        if (idx === -1) return null;
        accounts[idx] = { ...accounts[idx], ...data };
        setStored(STORAGE_KEYS.FUNDED_ACCOUNTS, accounts);
        return accounts[idx];
      },
      deleteAccount: async (id: string): Promise<boolean> => {
        let accounts = getStored<FundedAccount[]>(STORAGE_KEYS.FUNDED_ACCOUNTS, []);
        accounts = accounts.filter(a => a.id !== id);
        setStored(STORAGE_KEYS.FUNDED_ACCOUNTS, accounts);

        let phases = getStored<FundedPhase[]>(STORAGE_KEYS.FUNDED_PHASES, []);
        phases = phases.filter(p => p.funded_account_id !== id);
        setStored(STORAGE_KEYS.FUNDED_PHASES, phases);
        return true;
      },
      getPhases: async (fundedAccountId?: string): Promise<FundedPhase[]> => {
        const phases = getStored<FundedPhase[]>(STORAGE_KEYS.FUNDED_PHASES, []);
        return fundedAccountId ? phases.filter(p => p.funded_account_id === fundedAccountId) : phases;
      },
      createPhase: async (data: Partial<FundedPhase>): Promise<FundedPhase> => {
        console.log('[BrowserMockAPI] createPhase called:', data);
        const phases = getStored<FundedPhase[]>(STORAGE_KEYS.FUNDED_PHASES, []);
        const accSize = Number(data.account_size) || Number(data.starting_balance) || 100000;
        const targetAmt = data.profit_target_amount ?? (accSize * 0.1);
        const dailyLossAmt = data.max_daily_loss_amount ?? (accSize * 0.05);
        const maxLossAmt = data.max_overall_loss_amount ?? (accSize * 0.1);

        const newPhase: FundedPhase = {
          id: `phase_${Date.now()}`,
          funded_account_id: data.funded_account_id || '',
          name: data.name || 'Phase 1 - Challenge',
          phase_type: data.phase_type || 'challenge',
          starting_balance: Number(data.starting_balance) || accSize,
          account_size: accSize,
          profit_target_amount: targetAmt,
          profit_target_percent: (targetAmt / accSize) * 100,
          max_daily_loss_amount: dailyLossAmt,
          max_daily_loss_percent: (dailyLossAmt / accSize) * 100,
          max_overall_loss_amount: maxLossAmt,
          max_overall_loss_percent: (maxLossAmt / accSize) * 100,
          min_trading_days: Number(data.min_trading_days) || 4,
          time_limit_days: Number(data.time_limit_days) || 60,
          status: 'active',
          current_balance: Number(data.starting_balance) || accSize,
          current_equity: Number(data.starting_balance) || accSize,
          net_pnl: 0,
          profit_remaining: targetAmt,
          profit_progress_percent: 0,
          daily_loss_used: 0,
          daily_loss_remaining: dailyLossAmt,
          max_loss_used: 0,
          max_loss_remaining: maxLossAmt,
          trading_days: 0,
          total_trades: 0,
          win_rate: 0,
          profit_factor: 0
        };
        phases.push(newPhase);
        setStored(STORAGE_KEYS.FUNDED_PHASES, phases);
        return newPhase;
      },
      updatePhase: async (id: string, data: Partial<FundedPhase>): Promise<FundedPhase | null> => {
        const phases = getStored<FundedPhase[]>(STORAGE_KEYS.FUNDED_PHASES, []);
        const idx = phases.findIndex(p => p.id === id);
        if (idx === -1) return null;
        phases[idx] = { ...phases[idx], ...data };
        setStored(STORAGE_KEYS.FUNDED_PHASES, phases);
        return phases[idx];
      },
      deletePhase: async (id: string): Promise<boolean> => {
        let phases = getStored<FundedPhase[]>(STORAGE_KEYS.FUNDED_PHASES, []);
        phases = phases.filter(p => p.id !== id);
        setStored(STORAGE_KEYS.FUNDED_PHASES, phases);
        return true;
      }
    },
    strategies: {
      getAll: async (): Promise<Strategy[]> => {
        return getStored<Strategy[]>(STORAGE_KEYS.STRATEGIES, []);
      },
      getById: async (id: string): Promise<Strategy | null> => {
        const strats = getStored<Strategy[]>(STORAGE_KEYS.STRATEGIES, []);
        return strats.find(s => s.id === id) || null;
      },
      create: async (name: string, description?: string, rules?: string[]): Promise<Strategy> => {
        const strats = getStored<Strategy[]>(STORAGE_KEYS.STRATEGIES, []);
        const newId = `strat_${Date.now()}`;
        const newStrat: Strategy = {
          id: newId,
          name,
          description,
          is_active: 1,
          rules: (rules || []).map((r, i) => ({
            id: `rule_${Date.now()}_${i}`,
            strategy_id: newId,
            rule_text: r,
            rule_order: i + 1,
            is_active: 1
          }))
        };
        strats.unshift(newStrat);
        setStored(STORAGE_KEYS.STRATEGIES, strats);
        return newStrat;
      },
      update: async (id: string, name: string, description: string, rules?: { id?: string; text: string }[]): Promise<Strategy | null> => {
        const strats = getStored<Strategy[]>(STORAGE_KEYS.STRATEGIES, []);
        const idx = strats.findIndex(s => s.id === id);
        if (idx === -1) return null;
        strats[idx] = {
          ...strats[idx],
          name,
          description,
          rules: (rules || []).map((r, i) => ({
            id: r.id || `rule_${Date.now()}_${i}`,
            strategy_id: id,
            rule_text: r.text,
            rule_order: i + 1,
            is_active: 1
          }))
        };
        setStored(STORAGE_KEYS.STRATEGIES, strats);
        return strats[idx];
      },
      delete: async (id: string): Promise<boolean> => {
        let strats = getStored<Strategy[]>(STORAGE_KEYS.STRATEGIES, []);
        strats = strats.filter(s => s.id !== id);
        setStored(STORAGE_KEYS.STRATEGIES, strats);
        return true;
      },
      addRule: async (strategyId: string, ruleText: string): Promise<any> => {
        const strats = getStored<Strategy[]>(STORAGE_KEYS.STRATEGIES, []);
        const strat = strats.find(s => s.id === strategyId);
        if (!strat) throw new Error('Strategy not found');
        const rule = {
          id: `rule_${Date.now()}`,
          strategy_id: strategyId,
          rule_text: ruleText,
          rule_order: (strat.rules?.length || 0) + 1,
          is_active: 1
        };
        strat.rules = [...(strat.rules || []), rule];
        setStored(STORAGE_KEYS.STRATEGIES, strats);
        return rule;
      },
      updateRule: async (id: string, ruleText: string): Promise<boolean> => {
        const strats = getStored<Strategy[]>(STORAGE_KEYS.STRATEGIES, []);
        for (const s of strats) {
          const r = (s.rules || []).find(r => r.id === id);
          if (r) {
            r.rule_text = ruleText;
            setStored(STORAGE_KEYS.STRATEGIES, strats);
            return true;
          }
        }
        return false;
      },
      deleteRule: async (id: string): Promise<boolean> => {
        const strats = getStored<Strategy[]>(STORAGE_KEYS.STRATEGIES, []);
        for (const s of strats) {
          if (s.rules) {
            s.rules = s.rules.filter(r => r.id !== id);
          }
        }
        setStored(STORAGE_KEYS.STRATEGIES, strats);
        return true;
      },
      reorderRules: async (): Promise<boolean> => true
    },
    trades: {
      getAll: async (filters: TradeFilters = {}): Promise<{ trades: Trade[]; total: number }> => {
        let trades = getStored<Trade[]>(STORAGE_KEYS.TRADES, []);
        if (filters.accountId) trades = trades.filter(t => t.account_id === filters.accountId);
        if (filters.fundedPhaseId) trades = trades.filter(t => t.funded_phase_id === filters.fundedPhaseId);
        if (filters.reviewStatus) trades = trades.filter(t => t.review_status === filters.reviewStatus);
        const limit = filters.limit || 20;
        const offset = filters.offset || 0;
        return { trades: trades.slice(offset, offset + limit), total: trades.length };
      },
      getById: async (id: string): Promise<Trade | null> => {
        const trades = getStored<Trade[]>(STORAGE_KEYS.TRADES, []);
        return trades.find(t => t.id === id) || null;
      },
      getAdjacent: async (tradeId: string): Promise<{ prevId: string | null; nextId: string | null }> => {
        const trades = getStored<Trade[]>(STORAGE_KEYS.TRADES, []);
        const idx = trades.findIndex(t => t.id === tradeId);
        return {
          prevId: idx > 0 ? trades[idx - 1].id : null,
          nextId: idx < trades.length - 1 ? trades[idx + 1].id : null
        };
      },
      create: async (data: Partial<Trade>): Promise<Trade> => {
        console.log('[BrowserMockAPI] createTrade called:', data);
        const trades = getStored<Trade[]>(STORAGE_KEYS.TRADES, []);
        const newTrade: Trade = {
          id: `trade_${Date.now()}`,
          symbol: data.symbol || 'XAUUSD',
          direction: data.direction || 'BUY',
          volume: Number(data.volume) || 0.1,
          entry_price: Number(data.entry_price) || 0,
          exit_price: Number(data.exit_price) || 0,
          gross_profit: Number(data.gross_profit) || Number(data.net_pnl) || 0,
          net_pnl: Number(data.net_pnl) || 0,
          commission: Number(data.commission) || 0,
          swap: Number(data.swap) || 0,
          open_time: data.open_time || new Date().toISOString(),
          close_time: data.close_time || new Date().toISOString(),
          is_mock: 1,
          review_status: data.review_status || 'unreviewed',
          account_id: data.account_id,
          funded_phase_id: data.funded_phase_id,
          strategy_id: data.strategy_id,
          initial_risk_amount: data.initial_risk_amount,
          r_multiple: data.r_multiple
        };
        trades.unshift(newTrade);
        setStored(STORAGE_KEYS.TRADES, trades);
        return newTrade;
      },
      updateJournal: async (
        id: string, 
        data: Partial<Trade>, 
        tags?: string[], 
        mistakes?: string[], 
        ruleChecklist?: any[]
      ): Promise<Trade | null> => {
        const trades = getStored<Trade[]>(STORAGE_KEYS.TRADES, []);
        const idx = trades.findIndex(t => t.id === id);
        if (idx === -1) return null;

        const existing = trades[idx];
        const grossProfit = data.gross_profit !== undefined ? Number(data.gross_profit) : existing.gross_profit;
        const commission = data.commission !== undefined ? Number(data.commission) : existing.commission;
        const swap = data.swap !== undefined ? Number(data.swap) : existing.swap;
        const netPnl = data.net_pnl !== undefined 
          ? Number(data.net_pnl) 
          : (data.gross_profit !== undefined || data.commission !== undefined || data.swap !== undefined)
            ? Number((grossProfit + commission + swap).toFixed(2))
            : existing.net_pnl;

        const initialRisk = data.initial_risk_amount !== undefined ? Number(data.initial_risk_amount) : existing.initial_risk_amount;
        let rMultiple = data.r_multiple;
        if (initialRisk && initialRisk > 0) {
          rMultiple = Number((netPnl / initialRisk).toFixed(2));
        }

        const tagObjects = tags ? tags.map((name, i) => ({ id: `tag_${i}`, name, color: '#38bdf8' })) : existing.tags;
        const mistakeObjects = mistakes ? mistakes.map((name, i) => ({ id: `mistake_${i}`, name })) : existing.mistakes;
        const ruleResults = ruleChecklist ? ruleChecklist.map((r, i) => ({
          id: `rule_res_${i}`,
          trade_id: id,
          strategy_id: data.strategy_id || existing.strategy_id || '',
          strategy_rule_id: r.strategyRuleId,
          rule_text_snapshot: r.ruleText,
          rule_order_snapshot: r.ruleOrder,
          followed: r.followed ? 1 : 0
        })) : existing.rule_results;

        trades[idx] = { 
          ...existing, 
          ...data, 
          gross_profit: grossProfit,
          commission: commission,
          swap: swap,
          net_pnl: netPnl,
          r_multiple: rMultiple,
          tags: tagObjects,
          mistakes: mistakeObjects,
          rule_results: ruleResults,
          review_status: 'reviewed', 
          reviewed_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        setStored(STORAGE_KEYS.TRADES, trades);
        return trades[idx];
      },
      delete: async (id: string): Promise<boolean> => {
        let trades = getStored<Trade[]>(STORAGE_KEYS.TRADES, []);
        trades = trades.filter(t => t.id !== id);
        setStored(STORAGE_KEYS.TRADES, trades);
        return true;
      },
      getOverviewStats: async (): Promise<TradeOverviewStats> => {
        const trades = getStored<Trade[]>(STORAGE_KEYS.TRADES, []);
        const total = trades.length;
        const netPnL = trades.reduce((sum, t) => sum + Number(t.net_pnl || 0), 0);
        const wins = trades.filter(t => (t.net_pnl || 0) > 0);
        const losses = trades.filter(t => (t.net_pnl || 0) < 0);
        return {
          total_trades: total,
          net_pnl: netPnL,
          win_rate: total > 0 ? (wins.length / total) * 100 : 0,
          profit_factor: losses.length > 0 ? 2.4 : 3.0,
          expectancy: total > 0 ? netPnL / total : 0,
          max_drawdown: 850,
          max_drawdown_percent: 2.1,
          avg_win: wins.length > 0 ? wins.reduce((s, t) => s + (t.net_pnl || 0), 0) / wins.length : 0,
          avg_loss: losses.length > 0 ? Math.abs(losses.reduce((s, t) => s + (t.net_pnl || 0), 0) / losses.length) : 0,
          avg_r: 1.85,
          winning_trades: wins.length,
          losing_trades: losses.length,
          breakeven_trades: trades.filter(t => t.net_pnl === 0).length,
          unreviewed_count: trades.filter(t => t.review_status === 'unreviewed').length
        };
      },
      getEquityCurve: async () => [],
      getDailyPnL: async () => [],
      getSymbolStats: async () => [],
      getDirectionStats: async () => ({ buy_count: 0, sell_count: 0, buy_pnl: 0, sell_pnl: 0 }),
      getSessionStats: async () => [],
      getDayOfWeekStats: async () => [],
      getMistakeStats: async () => []
    },
    screenshots: {
      get: async (tradeId: string, timeframeTag?: string) => {
        const stored = getStored<Record<string, any[]>>('tj_mock_screenshots_v2', {});
        const list = stored[tradeId] || [];
        if (timeframeTag) {
          return list.find(s => s.timeframe_tag === timeframeTag) || null;
        }
        return list[0] || null;
      },
      getAll: async (tradeId: string) => {
        const stored = getStored<Record<string, any[]>>('tj_mock_screenshots_v2', {});
        return stored[tradeId] || [];
      },
      save: async (tradeId: string, base64Data: string, filename: string, mimeType: string, timeframeTag = 'entry', caption?: string) => {
        const stored = getStored<Record<string, any[]>>('tj_mock_screenshots_v2', {});
        const list = stored[tradeId] || [];
        const dataUrl = `data:${mimeType || 'image/png'};base64,${base64Data}`;
        const item = { 
          id: `ss_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`, 
          trade_id: tradeId, 
          filename: filename || 'screenshot.png', 
          mime_type: mimeType || 'image/png', 
          timeframe_tag: timeframeTag,
          caption: caption || '',
          dataUrl, 
          created_at: new Date().toISOString() 
        };
        const filtered = ['htf', 'entry', 'outcome'].includes(timeframeTag)
          ? list.filter(s => s.timeframe_tag !== timeframeTag)
          : list;
        filtered.push(item);
        stored[tradeId] = filtered;
        setStored('tj_mock_screenshots_v2', stored);
        return item;
      },
      delete: async (tradeId: string) => {
        const stored = getStored<Record<string, any[]>>('tj_mock_screenshots_v2', {});
        delete stored[tradeId];
        setStored('tj_mock_screenshots_v2', stored);
        return true;
      },
      deleteById: async (screenshotId: string) => {
        const stored = getStored<Record<string, any[]>>('tj_mock_screenshots_v2', {});
        for (const tradeId in stored) {
          stored[tradeId] = stored[tradeId].filter(s => s.id !== screenshotId);
        }
        setStored('tj_mock_screenshots_v2', stored);
        return true;
      },
      update: async (id: string, updates: any) => {
        const stored = getStored<Record<string, any[]>>('tj_mock_screenshots_v2', {});
        for (const tradeId in stored) {
          stored[tradeId] = stored[tradeId].map(s => s.id === id ? { ...s, ...updates } : s);
        }
        setStored('tj_mock_screenshots_v2', stored);
        return true;
      }
    },
    tags: {
      getAll: async () => [],
      create: async (name: string, color?: string) => ({ id: `tag_${Date.now()}`, name, color: color || '#3b82f6' })
    },
    mistakes: {
      getAll: async () => [],
      create: async (name: string) => ({ id: `m_${Date.now()}`, name, is_active: 1 })
    },
    calendar: {
      getDailyReview: async (date: string): Promise<DailyReview> => ({
        id: `rev_${date}`,
        date,
        trade_count: 0,
        winning_trades: 0,
        losing_trades: 0,
        pnl: 0,
        win_rate: 0,
        rules_followed_count: 0,
        rules_total_count: 0
      }),
      saveDailyReview: async (date: string, data: any): Promise<DailyReview> => ({
        id: `rev_${date}`,
        date,
        ...data
      }),
      getMonthlySummary: async () => null
    },
    mt5: {
      getConnections: async () => [
        { id: 'conn_dev', name: 'MetaTrader 5 Dev Bridge', broker: 'FTMO', account_number: '1092837', connection_type: 'local_bridge', status: 'CONNECTED', auto_sync_enabled: 1, sync_interval_minutes: 5 }
      ],
      createConnection: async (d: any) => ({ id: `conn_${Date.now()}`, name: d.name || 'MT5', broker: d.broker, account_number: d.account_number, connection_type: d.connection_type || 'local_bridge', status: 'CONNECTED', auto_sync_enabled: 1, sync_interval_minutes: 5 }),
      connectAccount: async (d: any) => ({ id: `conn_${Date.now()}`, name: `${d.broker} #${d.accountNumber}`, broker: d.broker, account_number: d.accountNumber, connection_type: 'local_bridge', status: 'CONNECTED', auto_sync_enabled: 1, sync_interval_minutes: 5 }),
      updateConnection: async () => null,
      deleteConnection: async () => true,
      getBridgeStatus: async () => ({ isRunning: true, port: 8189 }),
      getScripts: async ({ broker, accountNumber }: any) => ({
        pythonScript: `# MT5 Python Synchronizer\n# Broker: ${broker || 'FTMO'}\n# Account: ${accountNumber || '1029384'}\nimport MetaTrader5 as mt5\n...`,
        mql5Script: `// Sid's Trading Journal MQL5 Bridge EA\n...`,
        bridgeUrl: 'http://127.0.0.1:8189',
        port: 8189
      }),
      importFile: async () => ({ success: true, imported: 5, skipped: 0, total_found: 5, broker: 'FTMO', accountNumber: '1092837' }),
      testBridge: async () => ({ success: true, port: 8189, message: 'Bridge active & healthy on 127.0.0.1:8189' }),
      onTradesSynced: (cb: any) => {
        return () => {};
      }
    },
    settings: {
      get: async () => getStored(STORAGE_KEYS.SETTINGS, { theme: 'dark' }),
      set: async (key: string, value: string) => {
        const st = getStored<Record<string, string>>(STORAGE_KEYS.SETTINGS, {});
        st[key] = value;
        setStored(STORAGE_KEYS.SETTINGS, st);
        return true;
      }
    },
    backup: {
      export: async () => ({ success: true, path: 'backup.json' }),
      import: async () => ({ success: true })
    },
    export: {
      csv: async () => ({ success: true, rowsCount: 0, filePath: 'export.csv' })
    },
    system: {
      getInfo: async () => ({ platform: 'win32', arch: 'x64', appVersion: '1.0.0' })
    }
  };
};
