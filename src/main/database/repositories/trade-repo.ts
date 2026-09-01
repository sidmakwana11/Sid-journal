import { getDatabase } from '../connection';
import crypto from 'crypto';
import { TagRepository, Tag, Mistake } from './tag-repo';
import { ScreenshotRepository, TradeScreenshot } from './screenshot-repo';
import { RuleResultRepository, TradeRuleResult } from './rule-result-repo';

export interface Trade {
  id: string;
  account_id?: string;
  funded_phase_id?: string;
  mt5_connection_id?: string;
  mt5_account_number?: string;
  mt5_broker?: string;
  mt5_server?: string;
  mt5_position_id?: string;
  mt5_deal_id?: string;
  mt5_order_id?: string;
  mt5_magic?: number;
  mt5_comment?: string;
  symbol: string;
  direction: 'BUY' | 'SELL';
  volume: number;
  entry_price: number;
  exit_price: number;
  open_time: string;
  close_time: string;
  stop_loss?: number;
  take_profit?: number;
  gross_profit: number;
  commission: number;
  swap: number;
  net_pnl: number;
  is_mock: number;
  // Journal Overrides & Details
  manual_entry_price?: number;
  manual_exit_price?: number;
  manual_volume?: number;
  manual_stop_loss?: number;
  manual_take_profit?: number;
  initial_risk_amount?: number;
  r_multiple?: number;
  strategy_id?: string;
  review_status: 'unreviewed' | 'reviewed';
  session?: 'Asian' | 'London' | 'New York' | 'Custom';
  setup?: string;
  entry_reason?: string;
  exit_reason?: string;
  market_condition?: string;
  trade_quality?: number;
  emotion_before?: string;
  emotion_during?: string;
  emotion_after?: string;
  confidence?: number;
  discipline?: number;
  what_went_well?: string;
  what_went_wrong?: string;
  lesson_learned?: string;
  notes?: string;
  reviewed_at?: string;
  created_at?: string;
  updated_at?: string;
  // Joined Details
  strategy_name?: string;
  account_name?: string;
  funded_phase_name?: string;
  rules_followed_count?: number;
  rules_total_count?: number;
  rules_compliance_percent?: number;
  tags?: Tag[];
  mistakes?: Mistake[];
  screenshot?: TradeScreenshot | null;
  screenshots?: TradeScreenshot[];
  screenshot_count?: number;
  rule_results?: TradeRuleResult[];
}

export interface TradeFilters {
  accountId?: string;
  fundedPhaseId?: string;
  symbol?: string;
  direction?: 'BUY' | 'SELL';
  winLoss?: 'WIN' | 'LOSS' | 'BE';
  strategyId?: string;
  tagId?: string;
  mistakeId?: string;
  session?: string;
  reviewStatus?: 'unreviewed' | 'reviewed';
  dateFrom?: string;
  dateTo?: string;
  pnlMin?: number;
  pnlMax?: number;
  search?: string;
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface TradeOverviewStats {
  total_trades: number;
  net_pnl: number;
  win_rate: number;
  profit_factor: number;
  expectancy: number;
  max_drawdown: number;
  max_drawdown_percent: number;
  avg_win: number;
  avg_loss: number;
  avg_r: number;
  winning_trades: number;
  losing_trades: number;
  breakeven_trades: number;
  unreviewed_count: number;
}

export class TradeRepository {
  static getTrades(filters: TradeFilters = {}): { trades: Trade[]; total: number } {
    const db = getDatabase();
    const { whereClause, params } = this.buildWhereClause(filters);

    const countQuery = `
      SELECT COUNT(DISTINCT t.id) as total 
      FROM trades t
      LEFT JOIN trade_tags tt ON t.id = tt.trade_id
      LEFT JOIN trade_mistakes tm ON t.id = tm.trade_id
      ${whereClause}
    `;
    const countRow = db.prepare(countQuery).get(...params) as { total: number };
    const total = countRow?.total || 0;

    const sortBy = filters.sortBy || 'close_time';
    const sortOrder = filters.sortOrder || 'DESC';
    const limit = filters.limit !== undefined ? Number(filters.limit) : 50;
    const offset = filters.offset !== undefined ? Number(filters.offset) : 0;

    const dataQuery = `
      SELECT DISTINCT t.*,
        s.name as strategy_name,
        a.name as account_name,
        fp.name as funded_phase_name,
        (SELECT COUNT(*) FROM trade_rule_results trr WHERE trr.trade_id = t.id AND trr.followed = 1) as rules_followed_count,
        (SELECT COUNT(*) FROM trade_rule_results trr WHERE trr.trade_id = t.id) as rules_total_count,
        (SELECT filename FROM trade_screenshots ts WHERE ts.trade_id = t.id ORDER BY CASE timeframe_tag WHEN 'entry' THEN 1 WHEN 'htf' THEN 2 WHEN 'outcome' THEN 3 ELSE 4 END, created_at ASC LIMIT 1) as screenshot_filename,
        (SELECT COUNT(*) FROM trade_screenshots ts WHERE ts.trade_id = t.id) as screenshot_count
      FROM trades t
      LEFT JOIN strategies s ON t.strategy_id = s.id
      LEFT JOIN accounts a ON t.account_id = a.id
      LEFT JOIN funded_phases fp ON t.funded_phase_id = fp.id
      LEFT JOIN trade_tags tt ON t.id = tt.trade_id
      LEFT JOIN trade_mistakes tm ON t.id = tm.trade_id
      ${whereClause}
      ORDER BY t.${sortBy} ${sortOrder}
      LIMIT ? OFFSET ?
    `;

    const rows = db.prepare(dataQuery).all(...params, limit, offset) as any[];

    const trades: Trade[] = rows.map(r => {
      const totalRules = r.rules_total_count || 0;
      const followedRules = r.rules_followed_count || 0;
      const compliance = totalRules > 0 ? (followedRules / totalRules) * 100 : 0;
      return {
        ...r,
        rules_compliance_percent: compliance,
        screenshot_count: r.screenshot_count || (r.screenshot_filename ? 1 : 0),
        screenshot: r.screenshot_filename ? { filename: r.screenshot_filename } as any : null
      };
    });

    return { trades, total };
  }

  static getTrade(id: string): Trade | null {
    const db = getDatabase();
    const row = db.prepare(`
      SELECT t.*,
        s.name as strategy_name,
        a.name as account_name,
        fp.name as funded_phase_name,
        (SELECT COUNT(*) FROM trade_rule_results trr WHERE trr.trade_id = t.id AND trr.followed = 1) as rules_followed_count,
        (SELECT COUNT(*) FROM trade_rule_results trr WHERE trr.trade_id = t.id) as rules_total_count
      FROM trades t
      LEFT JOIN strategies s ON t.strategy_id = s.id
      LEFT JOIN accounts a ON t.account_id = a.id
      LEFT JOIN funded_phases fp ON t.funded_phase_id = fp.id
      WHERE t.id = ?
    `).get(id) as any;

    if (!row) return null;

    const totalRules = row.rules_total_count || 0;
    const followedRules = row.rules_followed_count || 0;
    const compliance = totalRules > 0 ? (followedRules / totalRules) * 100 : 0;

    const tags = TagRepository.getTradeTags(id);
    const mistakes = TagRepository.getTradeMistakes(id);
    const screenshots = ScreenshotRepository.getAllScreenshots(id);
    const screenshot = screenshots[0] || null;
    const rule_results = RuleResultRepository.getTradeRuleResults(id);

    return {
      ...row,
      rules_compliance_percent: compliance,
      tags,
      mistakes,
      screenshot,
      screenshots,
      screenshot_count: screenshots.length,
      rule_results
    };
  }

  static getAdjacentTradeIds(currentTradeId: string, filters: TradeFilters = {}): { prevId: string | null; nextId: string | null } {
    const db = getDatabase();
    const { whereClause, params } = this.buildWhereClause(filters);

    const orderedQuery = `
      SELECT DISTINCT t.id
      FROM trades t
      LEFT JOIN trade_tags tt ON t.id = tt.trade_id
      LEFT JOIN trade_mistakes tm ON t.id = tm.trade_id
      ${whereClause}
      ORDER BY t.close_time DESC
    `;

    const allIds = (db.prepare(orderedQuery).all(...params) as { id: string }[]).map(r => r.id);
    const idx = allIds.indexOf(currentTradeId);
    if (idx === -1) return { prevId: null, nextId: null };

    return {
      prevId: idx > 0 ? allIds[idx - 1] : null,
      nextId: idx < allIds.length - 1 ? allIds[idx + 1] : null
    };
  }

  static createTrade(data: Partial<Trade>, tagNames: string[] = [], mistakeNames: string[] = []): Trade {
    const db = getDatabase();
    const id = data.id || `trade_${crypto.randomBytes(8).toString('hex')}`;

    // Strict Account Validation: Trade must have a valid target account/phase
    const targetAccountId = data.account_id ? String(data.account_id).trim() : null;
    const targetFundedPhaseId = data.funded_phase_id ? String(data.funded_phase_id).trim() : null;

    if (!targetAccountId && !targetFundedPhaseId) {
      throw new Error('Validation Error: Trade must be assigned to an exact Personal Account or Funded Phase.');
    }

    if (targetAccountId) {
      const accRow = db.prepare(`SELECT id, account_number, mt5_connection_id FROM accounts WHERE id = ?`).get(targetAccountId) as any;
      if (!accRow) {
        throw new Error(`Validation Error: Personal Account with ID '${targetAccountId}' does not exist.`);
      }
    }

    if (targetFundedPhaseId) {
      const phaseRow = db.prepare(`SELECT id, account_number, mt5_connection_id FROM funded_phases WHERE id = ?`).get(targetFundedPhaseId) as any;
      if (!phaseRow) {
        throw new Error(`Validation Error: Funded Phase with ID '${targetFundedPhaseId}' does not exist.`);
      }
    }

    // Auto-calculate R-multiple if initial risk is provided
    let rMultiple = data.r_multiple;
    const netPnl = Number(data.net_pnl) || 0;
    const initialRisk = Number(data.initial_risk_amount);
    if ((rMultiple === undefined || rMultiple === null) && initialRisk > 0) {
      rMultiple = Number((netPnl / initialRisk).toFixed(2));
    }

    const normalizeIso = (d?: string | null): string => {
      if (!d) return new Date().toISOString();
      const str = String(d).trim();
      if (/^\d{10,13}$/.test(str)) {
        const num = parseInt(str, 10);
        return new Date(num > 1e11 ? num : num * 1000).toISOString();
      }
      try {
        const clean = str.replace(/\./g, '-');
        const dt = new Date(clean);
        if (!isNaN(dt.getTime())) return dt.toISOString();
      } catch {}
      return str;
    };

    const finalOpenTime = normalizeIso(data.open_time);
    const finalCloseTime = normalizeIso(data.close_time || data.open_time);

    const insertTx = db.transaction(() => {
      db.prepare(`
        INSERT INTO trades (
          id, account_id, funded_phase_id, mt5_connection_id,
          mt5_account_number, mt5_broker, mt5_server,
          mt5_position_id, mt5_deal_id, mt5_order_id, mt5_magic, mt5_comment,
          symbol, direction, volume, entry_price, exit_price,
          open_time, close_time, stop_loss, take_profit,
          gross_profit, commission, swap, net_pnl, is_mock,
          manual_entry_price, manual_exit_price, manual_volume,
          manual_stop_loss, manual_take_profit, initial_risk_amount, r_multiple,
          strategy_id, review_status, session, setup, entry_reason, exit_reason,
          market_condition, trade_quality, emotion_before, emotion_during, emotion_after,
          confidence, discipline, what_went_well, what_went_wrong, lesson_learned, notes
        ) VALUES (
          ?, ?, ?, ?,
          ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?
        )
      `).run(
        id,
        targetAccountId,
        targetFundedPhaseId,
        data.mt5_connection_id || null,
        data.mt5_account_number || null,
        data.mt5_broker || null,
        data.mt5_server || null,
        data.mt5_position_id || null,
        data.mt5_deal_id || null,
        data.mt5_order_id || null,
        data.mt5_magic || null,
        data.mt5_comment || null,
        (data.symbol || 'XAUUSD').toUpperCase(),
        data.direction || 'BUY',
        Number(data.volume) || 0.1,
        Number(data.entry_price) || 0,
        Number(data.exit_price) || 0,
        finalOpenTime,
        finalCloseTime,
        data.stop_loss || null,
        data.take_profit || null,
        Number(data.gross_profit) || netPnl,
        Number(data.commission) || 0,
        Number(data.swap) || 0,
        netPnl,
        data.is_mock ? 1 : 0,
        data.manual_entry_price || null,
        data.manual_exit_price || null,
        data.manual_volume || null,
        data.manual_stop_loss || null,
        data.manual_take_profit || null,
        initialRisk || null,
        rMultiple ?? null,
        data.strategy_id || null,
        data.review_status || 'unreviewed',
        data.session || this.detectSession(data.open_time || new Date().toISOString()),
        data.setup || null,
        data.entry_reason || null,
        data.exit_reason || null,
        data.market_condition || null,
        data.trade_quality || 0,
        data.emotion_before || null,
        data.emotion_during || null,
        data.emotion_after || null,
        data.confidence || null,
        data.discipline || null,
        data.what_went_well || null,
        data.what_went_wrong || null,
        data.lesson_learned || null,
        data.notes || null
      );

      if (tagNames.length > 0) {
        TagRepository.setTradeTags(id, tagNames);
      }
      if (mistakeNames.length > 0) {
        TagRepository.setTradeMistakes(id, mistakeNames);
      }
    });

    insertTx();
    return this.getTrade(id)!;
  }

  static updateTradeJournal(
    id: string,
    journalData: Partial<Trade>,
    tags?: string[],
    mistakes?: string[],
    ruleChecklist?: { strategyRuleId?: string; ruleText: string; ruleOrder: number; followed: boolean }[]
  ): Trade | null {
    const db = getDatabase();

    const existing = this.getTrade(id);
    if (!existing) return null;

    const effectiveGross = journalData.gross_profit !== undefined ? Number(journalData.gross_profit) : existing.gross_profit;
    const effectiveComm = journalData.commission !== undefined ? Number(journalData.commission) : existing.commission;
    const effectiveSwap = journalData.swap !== undefined ? Number(journalData.swap) : existing.swap;
    const effectiveNetPnl = journalData.net_pnl !== undefined 
      ? Number(journalData.net_pnl) 
      : (journalData.gross_profit !== undefined || journalData.commission !== undefined || journalData.swap !== undefined)
        ? Number((effectiveGross + effectiveComm + effectiveSwap).toFixed(2))
        : existing.net_pnl;

    // Auto-calculate R-multiple if initial risk is updated or net PnL is known
    let rMultiple = journalData.r_multiple;
    const effectiveRisk = journalData.initial_risk_amount !== undefined 
      ? Number(journalData.initial_risk_amount) 
      : existing.initial_risk_amount;

    if (effectiveRisk && effectiveRisk > 0) {
      rMultiple = Number((effectiveNetPnl / effectiveRisk).toFixed(2));
    }

    const effectiveOpenTime = journalData.open_time || existing.open_time;
    const effectiveCloseTime = journalData.close_time || existing.close_time;
    const effectiveSession = journalData.session || (journalData.open_time ? this.detectSession(journalData.open_time) : existing.session);

    const updateTx = db.transaction(() => {
      db.prepare(`
        UPDATE trades
        SET account_id = ?,
            funded_phase_id = ?,
            symbol = ?,
            direction = ?,
            volume = ?,
            entry_price = ?,
            exit_price = ?,
            open_time = ?,
            close_time = ?,
            stop_loss = ?,
            take_profit = ?,
            gross_profit = ?,
            commission = ?,
            swap = ?,
            net_pnl = ?,
            manual_entry_price = ?,
            manual_exit_price = ?,
            manual_volume = ?,
            manual_stop_loss = ?,
            manual_take_profit = ?,
            initial_risk_amount = ?,
            r_multiple = ?,
            strategy_id = ?,
            review_status = 'reviewed',
            session = ?,
            setup = COALESCE(?, setup),
            entry_reason = COALESCE(?, entry_reason),
            exit_reason = COALESCE(?, exit_reason),
            market_condition = COALESCE(?, market_condition),
            trade_quality = COALESCE(?, trade_quality),
            emotion_before = COALESCE(?, emotion_before),
            emotion_during = COALESCE(?, emotion_during),
            emotion_after = COALESCE(?, emotion_after),
            confidence = ?,
            discipline = ?,
            what_went_well = COALESCE(?, what_went_well),
            what_went_wrong = COALESCE(?, what_went_wrong),
            lesson_learned = COALESCE(?, lesson_learned),
            notes = COALESCE(?, notes),
            reviewed_at = datetime('now'),
            updated_at = datetime('now')
        WHERE id = ?
      `).run(
        journalData.account_id !== undefined ? journalData.account_id : existing.account_id,
        journalData.funded_phase_id !== undefined ? journalData.funded_phase_id : existing.funded_phase_id,
        journalData.symbol ? journalData.symbol.toUpperCase() : existing.symbol,
        journalData.direction || existing.direction,
        journalData.volume !== undefined ? Number(journalData.volume) : existing.volume,
        journalData.entry_price !== undefined ? Number(journalData.entry_price) : existing.entry_price,
        journalData.exit_price !== undefined ? Number(journalData.exit_price) : existing.exit_price,
        effectiveOpenTime,
        effectiveCloseTime,
        journalData.stop_loss !== undefined ? (journalData.stop_loss !== null && journalData.stop_loss !== ('' as any) ? Number(journalData.stop_loss) : null) : existing.stop_loss,
        journalData.take_profit !== undefined ? (journalData.take_profit !== null && journalData.take_profit !== ('' as any) ? Number(journalData.take_profit) : null) : existing.take_profit,
        effectiveGross,
        effectiveComm,
        effectiveSwap,
        effectiveNetPnl,
        journalData.manual_entry_price !== undefined ? journalData.manual_entry_price : existing.manual_entry_price,
        journalData.manual_exit_price !== undefined ? journalData.manual_exit_price : existing.manual_exit_price,
        journalData.manual_volume !== undefined ? journalData.manual_volume : existing.manual_volume,
        journalData.manual_stop_loss !== undefined ? journalData.manual_stop_loss : existing.manual_stop_loss,
        journalData.manual_take_profit !== undefined ? journalData.manual_take_profit : existing.manual_take_profit,
        effectiveRisk || null,
        rMultiple ?? null,
        journalData.strategy_id !== undefined ? journalData.strategy_id : existing.strategy_id,
        effectiveSession,
        journalData.setup,
        journalData.entry_reason,
        journalData.exit_reason,
        journalData.market_condition,
        journalData.trade_quality,
        journalData.emotion_before,
        journalData.emotion_during,
        journalData.emotion_after,
        journalData.confidence !== undefined ? journalData.confidence : null,
        journalData.discipline !== undefined ? journalData.discipline : null,
        journalData.what_went_well,
        journalData.what_went_wrong,
        journalData.lesson_learned,
        journalData.notes,
        id
      );

      if (tags !== undefined) {
        TagRepository.setTradeTags(id, tags);
      }
      if (mistakes !== undefined) {
        TagRepository.setTradeMistakes(id, mistakes);
      }

      // Save historical rule results snapshot
      const targetStrategyId = journalData.strategy_id || existing.strategy_id;
      if (ruleChecklist && targetStrategyId) {
        RuleResultRepository.saveTradeRuleResults(id, targetStrategyId, ruleChecklist);
      }
    });

    updateTx();
    return this.getTrade(id);
  }

  static deleteTrade(id: string): boolean {
    const db = getDatabase();
    // Also cleans up screenshot safely
    const ss = ScreenshotRepository.getScreenshot(id);
    if (ss) {
      ScreenshotRepository.deleteScreenshot(id);
    }
    const res = db.prepare(`DELETE FROM trades WHERE id = ?`).run(id);
    return res.changes > 0;
  }

  static getOverviewStats(filters: TradeFilters = {}): TradeOverviewStats {
    const db = getDatabase();
    const { whereClause, params } = this.buildWhereClause(filters);

    const rows = db.prepare(`
      SELECT DISTINCT t.id, t.net_pnl, t.r_multiple, t.close_time, t.review_status
      FROM trades t
      LEFT JOIN trade_tags tt ON t.id = tt.trade_id
      LEFT JOIN trade_mistakes tm ON t.id = tm.trade_id
      ${whereClause}
      ORDER BY t.close_time ASC
    `).all(...params) as { id: string; net_pnl: number; r_multiple: number | null; close_time: string; review_status: string }[];

    const totalTrades = rows.length;
    if (totalTrades === 0) {
      return {
        total_trades: 0,
        net_pnl: 0,
        win_rate: 0,
        profit_factor: 0,
        expectancy: 0,
        max_drawdown: 0,
        max_drawdown_percent: 0,
        avg_win: 0,
        avg_loss: 0,
        avg_r: 0,
        winning_trades: 0,
        losing_trades: 0,
        breakeven_trades: 0,
        unreviewed_count: 0
      };
    }

    let netPnl = 0;
    let winCount = 0;
    let lossCount = 0;
    let beCount = 0;
    let grossProfit = 0;
    let grossLoss = 0;
    let unreviewedCount = 0;
    let rSum = 0;
    let rCount = 0;

    let peakPnl = 0;
    let currentPnl = 0;
    let maxDrawdown = 0;

    for (const r of rows) {
      const pnl = Number(r.net_pnl);
      netPnl += pnl;
      currentPnl += pnl;

      if (currentPnl > peakPnl) {
        peakPnl = currentPnl;
      }
      const dd = peakPnl - currentPnl;
      if (dd > maxDrawdown) {
        maxDrawdown = dd;
      }

      if (pnl > 0) {
        winCount++;
        grossProfit += pnl;
      } else if (pnl < 0) {
        lossCount++;
        grossLoss += Math.abs(pnl);
      } else {
        beCount++;
      }

      if (r.review_status === 'unreviewed') {
        unreviewedCount++;
      }

      if (r.r_multiple !== null && !isNaN(Number(r.r_multiple))) {
        rSum += Number(r.r_multiple);
        rCount++;
      }
    }

    const winRate = (winCount / totalTrades) * 100;
    const avgWin = winCount > 0 ? grossProfit / winCount : 0;
    const avgLoss = lossCount > 0 ? grossLoss / lossCount : 0;
    const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : (grossProfit > 0 ? 999.99 : 0);
    
    // Expectancy = (Win% * AvgWin) - (Loss% * AvgLoss)
    const winPct = winCount / totalTrades;
    const lossPct = lossCount / totalTrades;
    const expectancy = (winPct * avgWin) - (lossPct * avgLoss);
    const avgR = rCount > 0 ? rSum / rCount : 0;

    const maxDrawdownPercent = peakPnl > 0 ? (maxDrawdown / peakPnl) * 100 : 0;

    return {
      total_trades: totalTrades,
      net_pnl: Number(netPnl.toFixed(2)),
      win_rate: Number(winRate.toFixed(1)),
      profit_factor: Number(profitFactor.toFixed(2)),
      expectancy: Number(expectancy.toFixed(2)),
      max_drawdown: Number(maxDrawdown.toFixed(2)),
      max_drawdown_percent: Number(maxDrawdownPercent.toFixed(1)),
      avg_win: Number(avgWin.toFixed(2)),
      avg_loss: Number(avgLoss.toFixed(2)),
      avg_r: Number(avgR.toFixed(2)),
      winning_trades: winCount,
      losing_trades: lossCount,
      breakeven_trades: beCount,
      unreviewed_count: unreviewedCount
    };
  }

  static getEquityCurve(filters: TradeFilters = {}): { date: string; time: string; pnl: number; accumulated_pnl: number; r: number | null }[] {
    const db = getDatabase();
    const { whereClause, params } = this.buildWhereClause(filters);

    const rows = db.prepare(`
      SELECT DISTINCT t.id, t.close_time, t.net_pnl, t.r_multiple
      FROM trades t
      LEFT JOIN trade_tags tt ON t.id = tt.trade_id
      LEFT JOIN trade_mistakes tm ON t.id = tm.trade_id
      ${whereClause}
      ORDER BY replace(t.close_time, '.', '-') ASC
    `).all(...params) as { id: string; close_time: string; net_pnl: number; r_multiple: number | null }[];

    let runningPnl = 0;
    return rows.map(r => {
      const pnl = Number(r.net_pnl);
      runningPnl += pnl;
      const cleanTime = (r.close_time || '').replace(/\./g, '-');
      return {
        date: cleanTime.substring(0, 10),
        time: cleanTime,
        pnl: pnl,
        accumulated_pnl: Number(runningPnl.toFixed(2)),
        r: r.r_multiple !== null ? Number(r.r_multiple) : null
      };
    });
  }

  static getDailyPnL(filters: TradeFilters = {}): { date: string; pnl: number; count: number; wins: number; losses: number }[] {
    const db = getDatabase();
    const { whereClause, params } = this.buildWhereClause(filters);

    const query = `
      SELECT 
        replace(substr(t.close_time, 1, 10), '.', '-') as date,
        SUM(t.net_pnl) as pnl,
        COUNT(DISTINCT t.id) as count,
        SUM(CASE WHEN t.net_pnl > 0 THEN 1 ELSE 0 END) as wins,
        SUM(CASE WHEN t.net_pnl < 0 THEN 1 ELSE 0 END) as losses
      FROM trades t
      LEFT JOIN trade_tags tt ON t.id = tt.trade_id
      LEFT JOIN trade_mistakes tm ON t.id = tm.trade_id
      ${whereClause}
      GROUP BY replace(substr(t.close_time, 1, 10), '.', '-')
      ORDER BY date ASC
    `;

    return db.prepare(query).all(...params) as any[];
  }

  static getSymbolStats(filters: TradeFilters = {}): any[] {
    const db = getDatabase();
    const { whereClause, params } = this.buildWhereClause(filters);

    const query = `
      SELECT 
        t.symbol,
        COUNT(DISTINCT t.id) as trade_count,
        SUM(t.net_pnl) as net_pnl,
        AVG(t.net_pnl) as avg_pnl,
        SUM(CASE WHEN t.net_pnl > 0 THEN 1 ELSE 0 END) as wins,
        SUM(CASE WHEN t.net_pnl < 0 THEN 1 ELSE 0 END) as losses,
        AVG(t.r_multiple) as avg_r
      FROM trades t
      LEFT JOIN trade_tags tt ON t.id = tt.trade_id
      LEFT JOIN trade_mistakes tm ON t.id = tm.trade_id
      ${whereClause}
      GROUP BY t.symbol
      ORDER BY net_pnl DESC
    `;

    const rows = db.prepare(query).all(...params) as any[];
    return rows.map(r => ({
      ...r,
      win_rate: r.trade_count > 0 ? (r.wins / r.trade_count) * 100 : 0
    }));
  }

  static getDirectionStats(filters: TradeFilters = {}): any {
    const db = getDatabase();
    const { whereClause, params } = this.buildWhereClause(filters);

    const query = `
      SELECT 
        t.direction,
        COUNT(DISTINCT t.id) as trade_count,
        SUM(t.net_pnl) as net_pnl,
        SUM(CASE WHEN t.net_pnl > 0 THEN 1 ELSE 0 END) as wins,
        SUM(CASE WHEN t.net_pnl < 0 THEN 1 ELSE 0 END) as losses,
        AVG(t.r_multiple) as avg_r
      FROM trades t
      LEFT JOIN trade_tags tt ON t.id = tt.trade_id
      LEFT JOIN trade_mistakes tm ON t.id = tm.trade_id
      ${whereClause}
      GROUP BY t.direction
    `;

    const rows = db.prepare(query).all(...params) as any[];
    const result: any = { BUY: null, SELL: null };

    rows.forEach(r => {
      const pfWins = db.prepare(`SELECT SUM(t.net_pnl) as val FROM trades t ${whereClause ? whereClause + ' AND' : 'WHERE'} t.direction = ? AND t.net_pnl > 0`).get(...params, r.direction) as any;
      const pfLoss = db.prepare(`SELECT SUM(t.net_pnl) as val FROM trades t ${whereClause ? whereClause + ' AND' : 'WHERE'} t.direction = ? AND t.net_pnl < 0`).get(...params, r.direction) as any;
      const grossW = Number(pfWins?.val || 0);
      const grossL = Math.abs(Number(pfLoss?.val || 0));
      const pf = grossL > 0 ? grossW / grossL : (grossW > 0 ? 999.99 : 0);

      result[r.direction] = {
        trade_count: r.trade_count,
        net_pnl: r.net_pnl,
        win_rate: r.trade_count > 0 ? (r.wins / r.trade_count) * 100 : 0,
        avg_r: r.avg_r || 0,
        profit_factor: pf
      };
    });

    return result;
  }

  static getSessionStats(filters: TradeFilters = {}): any[] {
    const db = getDatabase();
    const { whereClause, params } = this.buildWhereClause(filters);

    const query = `
      SELECT 
        COALESCE(t.session, 'Other') as session,
        COUNT(DISTINCT t.id) as trade_count,
        SUM(t.net_pnl) as net_pnl,
        SUM(CASE WHEN t.net_pnl > 0 THEN 1 ELSE 0 END) as wins,
        SUM(CASE WHEN t.net_pnl < 0 THEN 1 ELSE 0 END) as losses,
        AVG(t.r_multiple) as avg_r
      FROM trades t
      LEFT JOIN trade_tags tt ON t.id = tt.trade_id
      LEFT JOIN trade_mistakes tm ON t.id = tm.trade_id
      ${whereClause}
      GROUP BY COALESCE(t.session, 'Other')
      ORDER BY trade_count DESC
    `;

    const rows = db.prepare(query).all(...params) as any[];
    return rows.map(r => ({
      ...r,
      win_rate: r.trade_count > 0 ? (r.wins / r.trade_count) * 100 : 0
    }));
  }

  static getDayOfWeekStats(filters: TradeFilters = {}): any[] {
    const db = getDatabase();
    const { whereClause, params } = this.buildWhereClause(filters);

    // SQLite strftime('%w', date) gives 0=Sun, 1=Mon, ..., 6=Sat
    const query = `
      SELECT 
        strftime('%w', t.close_time) as day_index,
        COUNT(DISTINCT t.id) as trade_count,
        SUM(t.net_pnl) as net_pnl,
        SUM(CASE WHEN t.net_pnl > 0 THEN 1 ELSE 0 END) as wins,
        SUM(CASE WHEN t.net_pnl < 0 THEN 1 ELSE 0 END) as losses,
        AVG(t.r_multiple) as avg_r
      FROM trades t
      LEFT JOIN trade_tags tt ON t.id = tt.trade_id
      LEFT JOIN trade_mistakes tm ON t.id = tm.trade_id
      ${whereClause}
      GROUP BY strftime('%w', t.close_time)
      ORDER BY day_index ASC
    `;

    const dayNames: { [key: string]: string } = {
      '0': 'Sunday',
      '1': 'Monday',
      '2': 'Tuesday',
      '3': 'Wednesday',
      '4': 'Thursday',
      '5': 'Friday',
      '6': 'Saturday'
    };

    const rows = db.prepare(query).all(...params) as any[];
    return rows.map(r => ({
      day_index: r.day_index,
      day_name: dayNames[r.day_index] || `Day ${r.day_index}`,
      trade_count: r.trade_count,
      net_pnl: r.net_pnl,
      win_rate: r.trade_count > 0 ? (r.wins / r.trade_count) * 100 : 0,
      avg_r: r.avg_r || 0
    }));
  }

  static getMistakeAnalytics(filters: TradeFilters = {}): any[] {
    const db = getDatabase();
    const { whereClause, params } = this.buildWhereClause(filters);

    const query = `
      SELECT 
        m.name as mistake_name,
        COUNT(DISTINCT t.id) as occurrence_count,
        SUM(t.net_pnl) as total_pnl,
        AVG(t.net_pnl) as avg_pnl,
        SUM(CASE WHEN t.net_pnl > 0 THEN 1 ELSE 0 END) as wins,
        SUM(CASE WHEN t.net_pnl < 0 THEN 1 ELSE 0 END) as losses
      FROM trade_mistakes tm
      JOIN mistakes m ON tm.mistake_id = m.id
      JOIN trades t ON tm.trade_id = t.id
      ${whereClause}
      GROUP BY m.id
      ORDER BY occurrence_count DESC
    `;

    const rows = db.prepare(query).all(...params) as any[];
    return rows.map(r => ({
      ...r,
      win_rate: r.occurrence_count > 0 ? (r.wins / r.occurrence_count) * 100 : 0
    }));
  }

  private static buildWhereClause(filters: TradeFilters): { whereClause: string; params: any[] } {
    const conditions: string[] = [];
    const params: any[] = [];

    if (filters.accountId) {
      conditions.push(`t.account_id = ?`);
      params.push(filters.accountId);
    }
    if (filters.fundedPhaseId) {
      conditions.push(`t.funded_phase_id = ?`);
      params.push(filters.fundedPhaseId);
    }
    if (filters.symbol) {
      conditions.push(`t.symbol = ?`);
      params.push(filters.symbol.toUpperCase());
    }
    if (filters.direction) {
      conditions.push(`t.direction = ?`);
      params.push(filters.direction);
    }
    if (filters.winLoss) {
      if (filters.winLoss === 'WIN') conditions.push(`t.net_pnl > 0`);
      else if (filters.winLoss === 'LOSS') conditions.push(`t.net_pnl < 0`);
      else if (filters.winLoss === 'BE') conditions.push(`t.net_pnl = 0`);
    }
    if (filters.strategyId) {
      conditions.push(`t.strategy_id = ?`);
      params.push(filters.strategyId);
    }
    if (filters.tagId) {
      conditions.push(`tt.tag_id = ?`);
      params.push(filters.tagId);
    }
    if (filters.mistakeId) {
      conditions.push(`tm.mistake_id = ?`);
      params.push(filters.mistakeId);
    }
    if (filters.session) {
      conditions.push(`t.session = ?`);
      params.push(filters.session);
    }
    if (filters.reviewStatus) {
      conditions.push(`t.review_status = ?`);
      params.push(filters.reviewStatus);
    }
    if (filters.dateFrom) {
      conditions.push(`replace(substr(t.close_time, 1, 10), '.', '-') >= ?`);
      params.push(filters.dateFrom.substring(0, 10).replace(/\./g, '-'));
    }
    if (filters.dateTo) {
      conditions.push(`replace(substr(t.close_time, 1, 10), '.', '-') <= ?`);
      params.push(filters.dateTo.substring(0, 10).replace(/\./g, '-'));
    }
    if (filters.pnlMin !== undefined && !isNaN(filters.pnlMin)) {
      conditions.push(`t.net_pnl >= ?`);
      params.push(filters.pnlMin);
    }
    if (filters.pnlMax !== undefined && !isNaN(filters.pnlMax)) {
      conditions.push(`t.net_pnl <= ?`);
      params.push(filters.pnlMax);
    }
    if (filters.search && filters.search.trim()) {
      const term = `%${filters.search.trim()}%`;
      conditions.push(`(t.symbol LIKE ? OR t.notes LIKE ? OR t.setup LIKE ? OR t.mt5_position_id LIKE ?)`);
      params.push(term, term, term, term);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    return { whereClause, params };
  }

  private static detectSession(isoTimeStr: string): 'Asian' | 'London' | 'New York' | 'Custom' {
    try {
      const date = new Date(isoTimeStr);
      const hours = date.getUTCHours();
      if (hours >= 0 && hours < 8) return 'Asian';
      if (hours >= 8 && hours < 13) return 'London';
      if (hours >= 13 && hours < 21) return 'New York';
      return 'Custom';
    } catch {
      return 'Custom';
    }
  }
}
