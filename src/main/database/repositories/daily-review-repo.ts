import { getDatabase } from '../connection';
import crypto from 'crypto';

export interface DailyReview {
  id: string;
  date: string;
  account_id?: string;
  funded_phase_id?: string;
  what_went_well?: string;
  what_to_improve?: string;
  notes?: string;
  created_at?: string;
  updated_at?: string;
  // Computed daily stats
  pnl?: number;
  trade_count?: number;
  winning_trades?: number;
  losing_trades?: number;
  win_rate?: number;
  best_trade_pnl?: number;
  worst_trade_pnl?: number;
  strategies_used?: string[];
  mistakes_made?: string[];
  rules_followed_count?: number;
  rules_total_count?: number;
  screenshots_count?: number;
}

export class DailyReviewRepository {
  static getDailyReview(date: string, accountId?: string, fundedPhaseId?: string): DailyReview {
    const db = getDatabase();
    let query = `SELECT * FROM daily_reviews WHERE date = ?`;
    const params: any[] = [date];

    if (accountId) {
      query += ` AND account_id = ?`;
      params.push(accountId);
    } else if (fundedPhaseId) {
      query += ` AND funded_phase_id = ?`;
      params.push(fundedPhaseId);
    }

    const row = db.prepare(query).get(...params) as DailyReview | undefined;
    const baseReview: DailyReview = row || {
      id: '',
      date,
      account_id: accountId,
      funded_phase_id: fundedPhaseId,
      what_went_well: '',
      what_to_improve: '',
      notes: ''
    };

    // Aggregate daily trade statistics for this date
    let tradeWhere = `WHERE substr(t.close_time, 1, 10) = ?`;
    const tradeParams: any[] = [date];
    if (accountId) {
      tradeWhere += ` AND (t.account_id = ? OR ((t.account_id IS NULL OR t.account_id = '') AND (t.funded_phase_id IS NULL OR t.funded_phase_id = '') AND t.mt5_connection_id IN (SELECT mt5_connection_id FROM accounts WHERE id = ? AND mt5_connection_id IS NOT NULL)))`;
      tradeParams.push(accountId, accountId);
    } else if (fundedPhaseId) {
      tradeWhere += ` AND (t.funded_phase_id = ? OR ((t.funded_phase_id IS NULL OR t.funded_phase_id = '') AND (t.account_id IS NULL OR t.account_id = '') AND (
        t.mt5_connection_id IN (SELECT mt5_connection_id FROM funded_phases WHERE id = ? AND mt5_connection_id IS NOT NULL) OR
        t.mt5_connection_id IN (SELECT fa.mt5_connection_id FROM funded_accounts fa JOIN funded_phases fp ON fp.funded_account_id = fa.id WHERE fp.id = ? AND fa.mt5_connection_id IS NOT NULL)
      )))`;
      tradeParams.push(fundedPhaseId, fundedPhaseId, fundedPhaseId);
    }

    const trades = db.prepare(`
      SELECT t.id, t.net_pnl, t.strategy_id, s.name as strategy_name,
        (SELECT COUNT(*) FROM trade_screenshots ts WHERE ts.trade_id = t.id) as has_screenshot
      FROM trades t
      LEFT JOIN strategies s ON t.strategy_id = s.id
      ${tradeWhere}
    `).all(...tradeParams) as any[];

    if (trades.length > 0) {
      const pnl = trades.reduce((sum, t) => sum + Number(t.net_pnl), 0);
      const wins = trades.filter(t => Number(t.net_pnl) > 0);
      const losses = trades.filter(t => Number(t.net_pnl) < 0);
      const pnls = trades.map(t => Number(t.net_pnl));

      const strategies = Array.from(new Set(trades.filter(t => t.strategy_name).map(t => t.strategy_name)));
      const screenshotsCount = trades.reduce((sum, t) => sum + (t.has_screenshot ? 1 : 0), 0);

      // Mistakes on this day
      const tradeIds = trades.map(t => `'${t.id}'`).join(',');
      let mistakes: string[] = [];
      let rulesFollowed = 0;
      let rulesTotal = 0;

      if (tradeIds) {
        const mistakeRows = db.prepare(`
          SELECT DISTINCT m.name FROM trade_mistakes tm
          JOIN mistakes m ON tm.mistake_id = m.id
          WHERE tm.trade_id IN (${tradeIds})
        `).all() as { name: string }[];
        mistakes = mistakeRows.map(m => m.name);

        const ruleStats = db.prepare(`
          SELECT 
            SUM(CASE WHEN followed = 1 THEN 1 ELSE 0 END) as followed_count,
            COUNT(*) as total_count
          FROM trade_rule_results
          WHERE trade_id IN (${tradeIds})
        `).get() as { followed_count: number; total_count: number };

        rulesFollowed = ruleStats?.followed_count || 0;
        rulesTotal = ruleStats?.total_count || 0;
      }

      baseReview.pnl = Number(pnl.toFixed(2));
      baseReview.trade_count = trades.length;
      baseReview.winning_trades = wins.length;
      baseReview.losing_trades = losses.length;
      baseReview.win_rate = (wins.length / trades.length) * 100;
      baseReview.best_trade_pnl = Math.max(...pnls);
      baseReview.worst_trade_pnl = Math.min(...pnls);
      baseReview.strategies_used = strategies;
      baseReview.mistakes_made = mistakes;
      baseReview.rules_followed_count = rulesFollowed;
      baseReview.rules_total_count = rulesTotal;
      baseReview.screenshots_count = screenshotsCount;
    } else {
      baseReview.pnl = 0;
      baseReview.trade_count = 0;
      baseReview.winning_trades = 0;
      baseReview.losing_trades = 0;
      baseReview.win_rate = 0;
      baseReview.best_trade_pnl = 0;
      baseReview.worst_trade_pnl = 0;
      baseReview.strategies_used = [];
      baseReview.mistakes_made = [];
      baseReview.rules_followed_count = 0;
      baseReview.rules_total_count = 0;
      baseReview.screenshots_count = 0;
    }

    return baseReview;
  }

  static saveDailyReview(
    date: string,
    data: { what_went_well?: string; what_to_improve?: string; notes?: string },
    accountId?: string,
    fundedPhaseId?: string
  ): DailyReview {
    const db = getDatabase();
    const existing = this.getDailyReview(date, accountId, fundedPhaseId);
    const id = existing.id || `dr_${crypto.randomBytes(6).toString('hex')}`;

    db.prepare(`
      INSERT INTO daily_reviews (id, date, account_id, funded_phase_id, what_went_well, what_to_improve, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(date, account_id, funded_phase_id) DO UPDATE SET
        what_went_well = excluded.what_went_well,
        what_to_improve = excluded.what_to_improve,
        notes = excluded.notes,
        updated_at = datetime('now')
    `).run(
      id,
      date,
      accountId || null,
      fundedPhaseId || null,
      data.what_went_well || '',
      data.what_to_improve || '',
      data.notes || ''
    );

    return this.getDailyReview(date, accountId, fundedPhaseId);
  }

  static getMonthlySummary(year: number, month: number, accountId?: string, fundedPhaseId?: string): any {
    const db = getDatabase();
    const monthStr = month < 10 ? `0${month}` : `${month}`;
    const datePrefix = `${year}-${monthStr}`;

    let where = `WHERE substr(t.close_time, 1, 7) = ?`;
    const params: any[] = [datePrefix];
    if (accountId) {
      where += ` AND (t.account_id = ? OR ((t.account_id IS NULL OR t.account_id = '') AND (t.funded_phase_id IS NULL OR t.funded_phase_id = '') AND t.mt5_connection_id IN (SELECT mt5_connection_id FROM accounts WHERE id = ? AND mt5_connection_id IS NOT NULL)))`;
      params.push(accountId, accountId);
    } else if (fundedPhaseId) {
      where += ` AND (t.funded_phase_id = ? OR ((t.funded_phase_id IS NULL OR t.funded_phase_id = '') AND (t.account_id IS NULL OR t.account_id = '') AND (
        t.mt5_connection_id IN (SELECT mt5_connection_id FROM funded_phases WHERE id = ? AND mt5_connection_id IS NOT NULL) OR
        t.mt5_connection_id IN (SELECT fa.mt5_connection_id FROM funded_accounts fa JOIN funded_phases fp ON fp.funded_account_id = fa.id WHERE fp.id = ? AND fa.mt5_connection_id IS NOT NULL)
      )))`;
      params.push(fundedPhaseId, fundedPhaseId, fundedPhaseId);
    }

    const trades = db.prepare(`
      SELECT t.*, s.name as strategy_name
      FROM trades t
      LEFT JOIN strategies s ON t.strategy_id = s.id
      ${where}
    `).all(...params) as any[];

    if (trades.length === 0) {
      return {
        month: datePrefix,
        monthly_pnl: 0,
        total_trades: 0,
        win_rate: 0,
        profit_factor: 0,
        avg_win: 0,
        avg_loss: 0,
        avg_r: 0,
        best_day: 'N/A',
        worst_day: 'N/A',
        best_strategy: 'N/A',
        worst_strategy: 'N/A',
        most_common_mistake: 'None',
        rule_compliance: 0
      };
    }

    const wins = trades.filter(t => Number(t.net_pnl) > 0);
    const losses = trades.filter(t => Number(t.net_pnl) < 0);
    const totalPnl = trades.reduce((sum, t) => sum + Number(t.net_pnl), 0);
    const winRate = (wins.length / trades.length) * 100;
    const grossWin = wins.reduce((sum, t) => sum + Number(t.net_pnl), 0);
    const grossLoss = Math.abs(losses.reduce((sum, t) => sum + Number(t.net_pnl), 0));
    const profitFactor = grossLoss > 0 ? grossWin / grossLoss : (grossWin > 0 ? 999.99 : 0);
    const avgWin = wins.length > 0 ? grossWin / wins.length : 0;
    const avgLoss = losses.length > 0 ? grossLoss / losses.length : 0;

    const rTrades = trades.filter(t => t.r_multiple !== null && !isNaN(Number(t.r_multiple)));
    const avgR = rTrades.length > 0 ? rTrades.reduce((sum, t) => sum + Number(t.r_multiple), 0) / rTrades.length : 0;

    // Daily breakdown for best & worst day
    const dayPnl = new Map<string, number>();
    trades.forEach(t => {
      const d = t.close_time.substring(0, 10);
      dayPnl.set(d, (dayPnl.get(d) || 0) + Number(t.net_pnl));
    });

    let bestDay = 'N/A';
    let maxDayPnl = -Infinity;
    let worstDay = 'N/A';
    let minDayPnl = Infinity;

    dayPnl.forEach((pnl, day) => {
      if (pnl > maxDayPnl) {
        maxDayPnl = pnl;
        bestDay = `${day} (+$${pnl.toFixed(2)})`;
      }
      if (pnl < minDayPnl) {
        minDayPnl = pnl;
        worstDay = `${day} ($${pnl.toFixed(2)})`;
      }
    });

    // Strategy breakdown
    const stratPnl = new Map<string, number>();
    trades.forEach(t => {
      if (t.strategy_name) {
        stratPnl.set(t.strategy_name, (stratPnl.get(t.strategy_name) || 0) + Number(t.net_pnl));
      }
    });

    let bestStrat = 'N/A';
    let maxStratPnl = -Infinity;
    let worstStrat = 'N/A';
    let minStratPnl = Infinity;

    stratPnl.forEach((pnl, sName) => {
      if (pnl > maxStratPnl) {
        maxStratPnl = pnl;
        bestStrat = `${sName} (+$${pnl.toFixed(2)})`;
      }
      if (pnl < minStratPnl) {
        minStratPnl = pnl;
        worstStrat = `${sName} ($${pnl.toFixed(2)})`;
      }
    });

    // Most common mistake
    const tradeIds = trades.map(t => `'${t.id}'`).join(',');
    let mostCommonMistake = 'None';
    let ruleCompliance = 0;

    if (tradeIds) {
      const mistakeCountRow = db.prepare(`
        SELECT m.name, COUNT(*) as count 
        FROM trade_mistakes tm
        JOIN mistakes m ON tm.mistake_id = m.id
        WHERE tm.trade_id IN (${tradeIds})
        GROUP BY m.id
        ORDER BY count DESC
        LIMIT 1
      `).get() as { name: string; count: number } | undefined;

      if (mistakeCountRow) {
        mostCommonMistake = `${mistakeCountRow.name} (${mistakeCountRow.count}x)`;
      }

      const ruleStat = db.prepare(`
        SELECT 
          SUM(CASE WHEN followed = 1 THEN 1 ELSE 0 END) as followed,
          COUNT(*) as total
        FROM trade_rule_results
        WHERE trade_id IN (${tradeIds})
      `).get() as { followed: number; total: number };

      if (ruleStat && ruleStat.total > 0) {
        ruleCompliance = (ruleStat.followed / ruleStat.total) * 100;
      }
    }

    return {
      month: datePrefix,
      monthly_pnl: Number(totalPnl.toFixed(2)),
      total_trades: trades.length,
      win_rate: Number(winRate.toFixed(1)),
      profit_factor: Number(profitFactor.toFixed(2)),
      avg_win: Number(avgWin.toFixed(2)),
      avg_loss: Number(avgLoss.toFixed(2)),
      avg_r: Number(avgR.toFixed(2)),
      best_day: bestDay,
      worst_day: worstDay,
      best_strategy: bestStrat,
      worst_strategy: worstStrat,
      most_common_mistake: mostCommonMistake,
      rule_compliance: Number(ruleCompliance.toFixed(1))
    };
  }
}
