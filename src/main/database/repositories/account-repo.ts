import { getDatabase } from '../connection';
import crypto from 'crypto';

export interface PersonalAccount {
  id: string;
  name: string;
  broker?: string;
  account_number?: string;
  currency: string;
  initial_balance: number;
  current_balance: number;
  equity: number;
  mt5_connection_id?: string;
  is_active: number;
  notes?: string;
  created_at?: string;
  updated_at?: string;
  // Computed
  trade_count?: number;
  net_pnl?: number;
  win_rate?: number;
  mt5_connection_name?: string;
  mt5_status?: string;
  last_sync_time?: string;
}

export type PropAccountStatus = 'evaluation' | 'phase1_passed' | 'phase2_passed' | 'live_funded' | 'failed' | 'active' | 'passed' | 'archived';

export interface FundedAccount {
  id: string;
  name: string;
  prop_firm_name: string;
  account_number?: string;
  account_size: number;
  currency: string;
  status?: PropAccountStatus | string;
  mt5_connection_id?: string;
  notes?: string;
  is_active: number;
  created_at?: string;
  updated_at?: string;
  phases?: FundedPhase[];
  // Computed
  current_balance?: number;
  net_pnl?: number;
  target_balance?: number;
  max_loss_floor_balance?: number;
  is_rule_breached?: boolean;
  mt5_connection_name?: string;
  mt5_status?: string;
  last_sync_time?: string;
}

export interface FundedPhase {
  id: string;
  funded_account_id: string;
  name: string;
  phase_type: 'challenge' | 'verification' | 'funded' | 'custom';
  starting_balance: number;
  account_size: number;
  account_number?: string;
  profit_target_amount?: number;
  profit_target_percent?: number;
  max_daily_loss_amount?: number;
  max_daily_loss_percent?: number;
  max_overall_loss_amount?: number;
  max_overall_loss_percent?: number;
  min_trading_days: number;
  time_limit_days?: number;
  start_date?: string;
  end_date?: string;
  mt5_connection_id?: string;
  status: PropAccountStatus | string;
  notes?: string;
  created_at?: string;
  updated_at?: string;
  // Computed
  current_balance?: number;
  current_equity?: number;
  net_pnl?: number;
  target_balance?: number;
  max_loss_floor_balance?: number;
  is_rule_breached?: boolean;
  profit_remaining?: number;
  profit_progress_percent?: number;
  daily_loss_used?: number;
  daily_loss_remaining?: number;
  max_loss_used?: number;
  max_loss_remaining?: number;
  current_drawdown?: number;
  current_drawdown_percent?: number;
  trading_days?: number;
  total_trades?: number;
  win_rate?: number;
  profit_factor?: number;
  mt5_connection_name?: string;
  mt5_status?: string;
}

export class AccountRepository {
  static getPersonalAccounts(): PersonalAccount[] {
    const db = getDatabase();
    const rows = db.prepare(`
      SELECT a.*, 
        mc.name as mt5_connection_name,
        mc.status as mt5_status,
        mc.last_sync_time,
        COALESCE((SELECT COUNT(*) FROM trades t WHERE t.account_id = a.id), 0) as trade_count,
        COALESCE((SELECT SUM(t.net_pnl) FROM trades t WHERE t.account_id = a.id), 0) as net_pnl,
        COALESCE((SELECT CAST(SUM(CASE WHEN t.net_pnl > 0 THEN 1 ELSE 0 END) AS REAL) / NULLIF(COUNT(*), 0) * 100 FROM trades t WHERE t.account_id = a.id), 0) as win_rate
      FROM accounts a
      LEFT JOIN mt5_connections mc ON a.mt5_connection_id = mc.id
      ORDER BY a.created_at DESC
    `).all() as PersonalAccount[];

    return rows.map(r => ({
      ...r,
      current_balance: Number(r.initial_balance) + Number(r.net_pnl || 0),
      equity: Number(r.initial_balance) + Number(r.net_pnl || 0)
    }));
  }

  static getPersonalAccount(id: string): PersonalAccount | null {
    const db = getDatabase();
    const row = db.prepare(`
      SELECT a.*, 
        mc.name as mt5_connection_name,
        mc.status as mt5_status,
        mc.last_sync_time,
        COALESCE((SELECT COUNT(*) FROM trades t WHERE t.account_id = a.id), 0) as trade_count,
        COALESCE((SELECT SUM(t.net_pnl) FROM trades t WHERE t.account_id = a.id), 0) as net_pnl,
        COALESCE((SELECT CAST(SUM(CASE WHEN t.net_pnl > 0 THEN 1 ELSE 0 END) AS REAL) / NULLIF(COUNT(*), 0) * 100 FROM trades t WHERE t.account_id = a.id), 0) as win_rate
      FROM accounts a
      LEFT JOIN mt5_connections mc ON a.mt5_connection_id = mc.id
      WHERE a.id = ?
    `).get(id) as PersonalAccount | undefined;

    if (!row) return null;
    return {
      ...row,
      current_balance: Number(row.initial_balance) + Number(row.net_pnl || 0),
      equity: Number(row.initial_balance) + Number(row.net_pnl || 0)
    };
  }

  static createPersonalAccount(data: Partial<PersonalAccount>): PersonalAccount {
    const db = getDatabase();
    const id = data.id || `acc_${crypto.randomBytes(6).toString('hex')}`;
    const initialBalance = Number(data.initial_balance) || 0;
    
    db.prepare(`
      INSERT INTO accounts (id, name, broker, account_number, currency, initial_balance, current_balance, equity, mt5_connection_id, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      data.name || 'Personal Account',
      data.broker || '',
      data.account_number || null,
      data.currency || 'USD',
      initialBalance,
      initialBalance,
      initialBalance,
      data.mt5_connection_id || null,
      data.notes || ''
    );

    return this.getPersonalAccount(id)!;
  }

  static updatePersonalAccount(id: string, data: Partial<PersonalAccount>): PersonalAccount | null {
    const db = getDatabase();
    db.prepare(`
      UPDATE accounts 
      SET name = COALESCE(?, name),
          broker = COALESCE(?, broker),
          account_number = COALESCE(?, account_number),
          currency = COALESCE(?, currency),
          initial_balance = COALESCE(?, initial_balance),
          mt5_connection_id = ?,
          notes = COALESCE(?, notes),
          updated_at = datetime('now')
      WHERE id = ?
    `).run(
      data.name,
      data.broker,
      data.account_number !== undefined ? data.account_number : null,
      data.currency,
      data.initial_balance !== undefined ? Number(data.initial_balance) : null,
      data.mt5_connection_id !== undefined ? data.mt5_connection_id : null,
      data.notes,
      id
    );

    return this.getPersonalAccount(id);
  }

  static deletePersonalAccount(id: string): boolean {
    const db = getDatabase();
    const info = db.prepare(`DELETE FROM accounts WHERE id = ?`).run(id);
    return info.changes > 0;
  }

  static getFundedAccounts(): FundedAccount[] {
    const db = getDatabase();
    const accounts = db.prepare(`
      SELECT fa.*, 
        mc.name as mt5_connection_name,
        mc.status as mt5_status,
        mc.last_sync_time
      FROM funded_accounts fa
      LEFT JOIN mt5_connections mc ON fa.mt5_connection_id = mc.id
      ORDER BY fa.created_at DESC
    `).all() as FundedAccount[];

    for (const acc of accounts) {
      acc.phases = this.getFundedPhases(acc.id);
      // Aggregate account-level metrics from active/latest phase
      if (acc.phases && acc.phases.length > 0) {
        const activePhase = acc.phases.find(p => p.status === 'evaluation' || p.status === 'active') || acc.phases[acc.phases.length - 1];
        acc.current_balance = activePhase.current_balance;
        acc.net_pnl = activePhase.net_pnl;
        acc.target_balance = activePhase.target_balance;
        acc.max_loss_floor_balance = activePhase.max_loss_floor_balance;
        acc.is_rule_breached = activePhase.is_rule_breached;
      } else {
        acc.current_balance = Number(acc.account_size);
        acc.net_pnl = 0;
      }
    }
    return accounts;
  }

  static getFundedAccount(id: string): FundedAccount | null {
    const db = getDatabase();
    const account = db.prepare(`
      SELECT fa.*, 
        mc.name as mt5_connection_name,
        mc.status as mt5_status,
        mc.last_sync_time
      FROM funded_accounts fa
      LEFT JOIN mt5_connections mc ON fa.mt5_connection_id = mc.id
      WHERE fa.id = ?
    `).get(id) as FundedAccount | undefined;

    if (!account) return null;
    account.phases = this.getFundedPhases(account.id);
    if (account.phases && account.phases.length > 0) {
      const activePhase = account.phases.find(p => p.status === 'evaluation' || p.status === 'active') || account.phases[account.phases.length - 1];
      account.current_balance = activePhase.current_balance;
      account.net_pnl = activePhase.net_pnl;
      account.target_balance = activePhase.target_balance;
      account.max_loss_floor_balance = activePhase.max_loss_floor_balance;
      account.is_rule_breached = activePhase.is_rule_breached;
    } else {
      account.current_balance = Number(account.account_size);
      account.net_pnl = 0;
    }
    return account;
  }

  static createFundedAccount(data: Partial<FundedAccount> & { createDefaultPhase?: boolean; profit_target_percent?: number; max_daily_loss_percent?: number; max_overall_loss_percent?: number; min_trading_days?: number; mt5_connection_id?: string }): FundedAccount {
    const db = getDatabase();
    const id = data.id || `fa_${crypto.randomBytes(6).toString('hex')}`;
    const accountSize = Number(data.account_size) || 100000;
    const initialStatus = data.status || 'evaluation';
    
    db.prepare(`
      INSERT INTO funded_accounts (id, name, prop_firm_name, account_number, account_size, currency, notes, mt5_connection_id, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      data.name || 'Prop Firm Account',
      data.prop_firm_name || 'Prop Firm',
      data.account_number || null,
      accountSize,
      data.currency || 'USD',
      data.notes || '',
      data.mt5_connection_id || null,
      initialStatus
    );

    // Auto-create Phase 1 Challenge by default
    if (data.createDefaultPhase !== false) {
      const targetPct = data.profit_target_percent ?? 10;
      const dailyLossPct = data.max_daily_loss_percent ?? 5;
      const maxOverallLossPct = data.max_overall_loss_percent ?? 10;
      const minDays = data.min_trading_days ?? 4;

      const createdPhase = this.createFundedPhase({
        funded_account_id: id,
        name: 'Phase 1 - Challenge',
        phase_type: 'challenge',
        starting_balance: accountSize,
        account_size: accountSize,
        account_number: data.account_number || undefined,
        profit_target_amount: (accountSize * targetPct) / 100,
        profit_target_percent: targetPct,
        max_daily_loss_amount: (accountSize * dailyLossPct) / 100,
        max_daily_loss_percent: dailyLossPct,
        max_overall_loss_amount: (accountSize * maxOverallLossPct) / 100,
        max_overall_loss_percent: maxOverallLossPct,
        min_trading_days: minDays,
        time_limit_days: 60,
        mt5_connection_id: data.mt5_connection_id || undefined,
        status: initialStatus,
        notes: `${data.prop_firm_name || 'Prop Firm'} Phase 1 Evaluation`
      });

      if (data.mt5_connection_id && createdPhase) {
        db.prepare(`
          UPDATE trades 
          SET funded_phase_id = ?, account_id = NULL 
          WHERE mt5_connection_id = ?
        `).run(createdPhase.id, data.mt5_connection_id);
      }
    }

    return this.getFundedAccount(id)!;
  }

  static updateFundedAccount(id: string, data: Partial<FundedAccount>): FundedAccount | null {
    const db = getDatabase();
    db.prepare(`
      UPDATE funded_accounts 
      SET name = COALESCE(?, name),
          prop_firm_name = COALESCE(?, prop_firm_name),
          account_number = COALESCE(?, account_number),
          account_size = COALESCE(?, account_size),
          currency = COALESCE(?, currency),
          notes = COALESCE(?, notes),
          mt5_connection_id = ?,
          status = COALESCE(?, status),
          updated_at = datetime('now')
      WHERE id = ?
    `).run(
      data.name,
      data.prop_firm_name,
      data.account_number !== undefined ? data.account_number : null,
      data.account_size !== undefined ? Number(data.account_size) : null,
      data.currency,
      data.notes,
      data.mt5_connection_id !== undefined ? data.mt5_connection_id : null,
      data.status !== undefined ? data.status : null,
      id
    );

    if (data.status) {
      // Also sync active phase status if needed
      db.prepare(`UPDATE funded_phases SET status = ? WHERE funded_account_id = ?`).run(data.status, id);
    }

    if (data.mt5_connection_id) {
      const firstPhase = db.prepare(`SELECT id FROM funded_phases WHERE funded_account_id = ? ORDER BY created_at ASC LIMIT 1`).get(id) as { id: string } | undefined;
      if (firstPhase) {
        db.prepare(`UPDATE funded_phases SET mt5_connection_id = ? WHERE id = ?`).run(data.mt5_connection_id, firstPhase.id);
        db.prepare(`UPDATE trades SET funded_phase_id = ?, account_id = NULL WHERE mt5_connection_id = ?`).run(firstPhase.id, data.mt5_connection_id);
      }
    }

    return this.getFundedAccount(id);
  }

  static deleteFundedAccount(id: string): boolean {
    const db = getDatabase();
    const info = db.prepare(`DELETE FROM funded_accounts WHERE id = ?`).run(id);
    return info.changes > 0;
  }

  static getFundedPhases(fundedAccountId?: string): FundedPhase[] {
    const db = getDatabase();
    let query = `
      SELECT fp.*, 
        COALESCE(mc.name, mc_fa.name) as mt5_connection_name,
        COALESCE(mc.status, mc_fa.status) as mt5_status
      FROM funded_phases fp
      JOIN funded_accounts fa ON fp.funded_account_id = fa.id
      LEFT JOIN mt5_connections mc ON fp.mt5_connection_id = mc.id
      LEFT JOIN mt5_connections mc_fa ON fa.mt5_connection_id = mc_fa.id
    `;
    const params: any[] = [];
    if (fundedAccountId) {
      query += ` WHERE fp.funded_account_id = ?`;
      params.push(fundedAccountId);
    }
    query += ` ORDER BY fp.created_at ASC`;

    const phases = db.prepare(query).all(...params) as FundedPhase[];
    return phases.map(p => this.computePhaseMetrics(p));
  }

  static getFundedPhase(id: string): FundedPhase | null {
    const db = getDatabase();
    const phase = db.prepare(`
      SELECT fp.*, 
        COALESCE(mc.name, mc_fa.name) as mt5_connection_name,
        COALESCE(mc.status, mc_fa.status) as mt5_status
      FROM funded_phases fp
      JOIN funded_accounts fa ON fp.funded_account_id = fa.id
      LEFT JOIN mt5_connections mc ON fp.mt5_connection_id = mc.id
      LEFT JOIN mt5_connections mc_fa ON fa.mt5_connection_id = mc_fa.id
      WHERE fp.id = ?
    `).get(id) as FundedPhase | undefined;

    if (!phase) return null;
    return this.computePhaseMetrics(phase);
  }

  static createFundedPhase(data: Partial<FundedPhase>): FundedPhase {
    const db = getDatabase();
    const id = data.id || `phase_${crypto.randomBytes(6).toString('hex')}`;
    const startingBalance = Number(data.starting_balance) || Number(data.account_size) || 100000;
    const accountSize = Number(data.account_size) || startingBalance;

    // Calculate default profit target & loss limits if percent is provided
    let profitTargetAmt = data.profit_target_amount;
    if (profitTargetAmt === undefined && data.profit_target_percent) {
      profitTargetAmt = (accountSize * data.profit_target_percent) / 100;
    }
    let maxDailyLossAmt = data.max_daily_loss_amount;
    if (maxDailyLossAmt === undefined && data.max_daily_loss_percent) {
      maxDailyLossAmt = (accountSize * data.max_daily_loss_percent) / 100;
    }
    let maxOverallLossAmt = data.max_overall_loss_amount;
    if (maxOverallLossAmt === undefined && data.max_overall_loss_percent) {
      maxOverallLossAmt = (accountSize * data.max_overall_loss_percent) / 100;
    }

    db.prepare(`
      INSERT INTO funded_phases (
        id, funded_account_id, name, phase_type, starting_balance, account_size, account_number,
        profit_target_amount, profit_target_percent, max_daily_loss_amount, max_daily_loss_percent,
        max_overall_loss_amount, max_overall_loss_percent, min_trading_days, time_limit_days,
        start_date, end_date, mt5_connection_id, status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      data.funded_account_id,
      data.name || 'Phase 1 - Challenge',
      data.phase_type || 'challenge',
      startingBalance,
      accountSize,
      data.account_number || null,
      profitTargetAmt ?? null,
      data.profit_target_percent ?? null,
      maxDailyLossAmt ?? null,
      data.max_daily_loss_percent ?? null,
      maxOverallLossAmt ?? null,
      data.max_overall_loss_percent ?? null,
      data.min_trading_days || 0,
      data.time_limit_days ?? null,
      data.start_date || null,
      data.end_date || null,
      data.mt5_connection_id || null,
      data.status || 'active',
      data.notes || ''
    );

    return this.getFundedPhase(id)!;
  }

  static updateFundedPhase(id: string, data: Partial<FundedPhase>): FundedPhase | null {
    const db = getDatabase();
    db.prepare(`
      UPDATE funded_phases
      SET name = COALESCE(?, name),
          phase_type = COALESCE(?, phase_type),
          starting_balance = COALESCE(?, starting_balance),
          account_size = COALESCE(?, account_size),
          account_number = COALESCE(?, account_number),
          profit_target_amount = ?,
          profit_target_percent = ?,
          max_daily_loss_amount = ?,
          max_daily_loss_percent = ?,
          max_overall_loss_amount = ?,
          max_overall_loss_percent = ?,
          min_trading_days = COALESCE(?, min_trading_days),
          time_limit_days = ?,
          start_date = ?,
          end_date = ?,
          mt5_connection_id = ?,
          status = COALESCE(?, status),
          notes = COALESCE(?, notes),
          updated_at = datetime('now')
      WHERE id = ?
    `).run(
      data.name,
      data.phase_type,
      data.starting_balance !== undefined ? Number(data.starting_balance) : null,
      data.account_size !== undefined ? Number(data.account_size) : null,
      data.account_number !== undefined ? data.account_number : null,
      data.profit_target_amount !== undefined ? data.profit_target_amount : null,
      data.profit_target_percent !== undefined ? data.profit_target_percent : null,
      data.max_daily_loss_amount !== undefined ? data.max_daily_loss_amount : null,
      data.max_daily_loss_percent !== undefined ? data.max_daily_loss_percent : null,
      data.max_overall_loss_amount !== undefined ? data.max_overall_loss_amount : null,
      data.max_overall_loss_percent !== undefined ? data.max_overall_loss_percent : null,
      data.min_trading_days,
      data.time_limit_days !== undefined ? data.time_limit_days : null,
      data.start_date !== undefined ? data.start_date : null,
      data.end_date !== undefined ? data.end_date : null,
      data.mt5_connection_id !== undefined ? data.mt5_connection_id : null,
      data.status,
      data.notes,
      id
    );

    return this.getFundedPhase(id);
  }

  static deleteFundedPhase(id: string): boolean {
    const db = getDatabase();
    const info = db.prepare(`DELETE FROM funded_phases WHERE id = ?`).run(id);
    return info.changes > 0;
  }

  private static computePhaseMetrics(phase: FundedPhase): FundedPhase {
    const db = getDatabase();
    const trades = db.prepare(`
      SELECT net_pnl, close_time, substr(close_time, 1, 10) as trade_date
      FROM trades 
      WHERE funded_phase_id = ?
      ORDER BY close_time ASC
    `).all(phase.id) as { net_pnl: number; close_time: string; trade_date: string }[];

    const totalTrades = trades.length;
    const netPnL = trades.reduce((sum, t) => sum + Number(t.net_pnl), 0);
    const winningTrades = trades.filter(t => Number(t.net_pnl) > 0);
    const losingTrades = trades.filter(t => Number(t.net_pnl) < 0);
    const winRate = totalTrades > 0 ? (winningTrades.length / totalTrades) * 100 : 0;
    
    const grossProfit = winningTrades.reduce((sum, t) => sum + Number(t.net_pnl), 0);
    const grossLoss = Math.abs(losingTrades.reduce((sum, t) => sum + Number(t.net_pnl), 0));
    const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : (grossProfit > 0 ? 999.99 : 0);

    const startingBalance = Number(phase.starting_balance);
    const currentBalance = startingBalance + netPnL;
    const currentEquity = currentBalance;

    // Profit target metrics
    const profitTargetAmt = Number(phase.profit_target_amount) || 0;
    const profitRemaining = profitTargetAmt > 0 ? Math.max(0, profitTargetAmt - netPnL) : 0;
    const profitProgressPercent = profitTargetAmt > 0 ? Math.min(100, Math.max(0, (netPnL / profitTargetAmt) * 100)) : 0;

    // Daily loss metrics (today's P&L)
    const todayStr = new Date().toISOString().substring(0, 10);
    const todayTrades = trades.filter(t => t.trade_date === todayStr);
    const todayPnL = todayTrades.reduce((sum, t) => sum + Number(t.net_pnl), 0);
    const dailyLossLimit = Number(phase.max_daily_loss_amount) || 0;
    const dailyLossUsed = todayPnL < 0 ? Math.abs(todayPnL) : 0;
    const dailyLossRemaining = dailyLossLimit > 0 ? Math.max(0, dailyLossLimit - dailyLossUsed) : 0;

    // Overall max loss & Drawdown calculation
    const maxOverallLoss = Number(phase.max_overall_loss_amount) || 0;
    let peakBalance = startingBalance;
    let runningBalance = startingBalance;
    let maxDrawdown = 0;

    for (const t of trades) {
      runningBalance += Number(t.net_pnl);
      if (runningBalance > peakBalance) {
        peakBalance = runningBalance;
      }
      const dd = peakBalance - runningBalance;
      if (dd > maxDrawdown) {
        maxDrawdown = dd;
      }
    }

    const currentLossFromStart = Math.max(0, startingBalance - currentBalance);
    const maxLossUsed = currentLossFromStart;
    const maxLossRemaining = maxOverallLoss > 0 ? Math.max(0, maxOverallLoss - maxLossUsed) : 0;
    const currentDrawdown = peakBalance - currentBalance;
    const currentDrawdownPercent = peakBalance > 0 ? (currentDrawdown / peakBalance) * 100 : 0;

    // Distinct trading days
    const uniqueDates = new Set(trades.map(t => t.trade_date));
    const tradingDays = uniqueDates.size;

    // Rule-calibrated Balance Targets
    const targetBalance = profitTargetAmt > 0 ? startingBalance + profitTargetAmt : startingBalance;
    const maxLossFloorBalance = maxOverallLoss > 0 ? startingBalance - maxOverallLoss : startingBalance;
    const isDailyLossBreached = dailyLossLimit > 0 && dailyLossUsed >= dailyLossLimit;
    const isOverallLossBreached = maxOverallLoss > 0 && currentLossFromStart >= maxOverallLoss;
    const isRuleBreached = isDailyLossBreached || isOverallLossBreached;

    return {
      ...phase,
      current_balance: currentBalance,
      current_equity: currentEquity,
      net_pnl: netPnL,
      target_balance: targetBalance,
      max_loss_floor_balance: maxLossFloorBalance,
      is_rule_breached: isRuleBreached,
      profit_remaining: profitRemaining,
      profit_progress_percent: profitProgressPercent,
      daily_loss_used: dailyLossUsed,
      daily_loss_remaining: dailyLossRemaining,
      max_loss_used: maxLossUsed,
      max_loss_remaining: maxLossRemaining,
      current_drawdown: currentDrawdown,
      current_drawdown_percent: currentDrawdownPercent,
      trading_days: tradingDays,
      total_trades: totalTrades,
      win_rate: winRate,
      profit_factor: profitFactor
    };
  }
}
