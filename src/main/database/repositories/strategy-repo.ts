import { getDatabase } from '../connection';
import crypto from 'crypto';

export interface StrategyRule {
  id: string;
  strategy_id: string;
  rule_text: string;
  rule_order: number;
  is_active: number;
  created_at?: string;
  updated_at?: string;
}

export interface Strategy {
  id: string;
  name: string;
  description?: string;
  is_active: number;
  created_at?: string;
  updated_at?: string;
  rules?: StrategyRule[];
  // Computed Performance Metrics
  trade_count?: number;
  win_rate?: number;
  net_pnl?: number;
  avg_r?: number;
  profit_factor?: number;
  avg_rule_compliance?: number;
  all_rules_followed_win_rate?: number;
  all_rules_followed_pnl?: number;
  all_rules_followed_count?: number;
  rules_violated_win_rate?: number;
  rules_violated_pnl?: number;
  rules_violated_count?: number;
  most_violated_rule?: string;
  best_symbol?: string;
  worst_symbol?: string;
}

export class StrategyRepository {
  static getStrategies(filters?: { accountId?: string; fundedPhaseId?: string }): Strategy[] {
    const db = getDatabase();
    const strategies = db.prepare(`
      SELECT * FROM strategies WHERE is_active = 1 ORDER BY name ASC
    `).all() as Strategy[];

    for (const strat of strategies) {
      strat.rules = this.getStrategyRules(strat.id);
      this.populateStrategyMetrics(strat, filters);
    }

    return strategies;
  }

  static getStrategy(id: string, filters?: { accountId?: string; fundedPhaseId?: string }): Strategy | null {
    const db = getDatabase();
    const strategy = db.prepare(`
      SELECT * FROM strategies WHERE id = ?
    `).get(id) as Strategy | undefined;

    if (!strategy) return null;
    strategy.rules = this.getStrategyRules(strategy.id);
    this.populateStrategyMetrics(strategy, filters);
    return strategy;
  }

  static getStrategyRules(strategyId: string): StrategyRule[] {
    const db = getDatabase();
    return db.prepare(`
      SELECT * FROM strategy_rules 
      WHERE strategy_id = ? AND is_active = 1 
      ORDER BY rule_order ASC
    `).all(strategyId) as StrategyRule[];
  }

  static createStrategy(name: string, description: string = '', rules: string[] = []): Strategy {
    const db = getDatabase();
    const id = `strat_${crypto.randomBytes(6).toString('hex')}`;

    const insertStrategy = db.transaction(() => {
      db.prepare(`
        INSERT INTO strategies (id, name, description)
        VALUES (?, ?, ?)
      `).run(id, name, description);

      const ruleStmt = db.prepare(`
        INSERT INTO strategy_rules (id, strategy_id, rule_text, rule_order)
        VALUES (?, ?, ?, ?)
      `);

      rules.forEach((ruleText, index) => {
        if (ruleText.trim()) {
          const ruleId = `rule_${crypto.randomBytes(6).toString('hex')}`;
          ruleStmt.run(ruleId, id, ruleText.trim(), index + 1);
        }
      });
    });

    insertStrategy();
    return this.getStrategy(id)!;
  }

  static updateStrategy(id: string, name: string, description: string, rules?: { id?: string; text: string }[]): Strategy | null {
    const db = getDatabase();
    const updateTx = db.transaction(() => {
      db.prepare(`
        UPDATE strategies 
        SET name = ?, description = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(name, description, id);

      if (rules) {
        // Soft delete old rules or replace
        db.prepare(`DELETE FROM strategy_rules WHERE strategy_id = ?`).run(id);
        const ruleStmt = db.prepare(`
          INSERT INTO strategy_rules (id, strategy_id, rule_text, rule_order)
          VALUES (?, ?, ?, ?)
        `);

        rules.forEach((r, idx) => {
          if (r.text.trim()) {
            const ruleId = r.id || `rule_${crypto.randomBytes(6).toString('hex')}`;
            ruleStmt.run(ruleId, id, r.text.trim(), idx + 1);
          }
        });
      }
    });

    updateTx();
    return this.getStrategy(id);
  }

  static deleteStrategy(id: string): boolean {
    const db = getDatabase();
    const res = db.prepare(`DELETE FROM strategies WHERE id = ?`).run(id);
    return res.changes > 0;
  }

  static addStrategyRule(strategyId: string, ruleText: string): StrategyRule {
    const db = getDatabase();
    const id = `rule_${crypto.randomBytes(6).toString('hex')}`;
    const maxOrderRow = db.prepare(`
      SELECT COALESCE(MAX(rule_order), 0) as max_order FROM strategy_rules WHERE strategy_id = ?
    `).get(strategyId) as { max_order: number };

    const nextOrder = (maxOrderRow?.max_order || 0) + 1;
    db.prepare(`
      INSERT INTO strategy_rules (id, strategy_id, rule_text, rule_order)
      VALUES (?, ?, ?, ?)
    `).run(id, strategyId, ruleText.trim(), nextOrder);

    return {
      id,
      strategy_id: strategyId,
      rule_text: ruleText.trim(),
      rule_order: nextOrder,
      is_active: 1
    };
  }

  static updateStrategyRule(id: string, ruleText: string): boolean {
    const db = getDatabase();
    const res = db.prepare(`
      UPDATE strategy_rules SET rule_text = ?, updated_at = datetime('now') WHERE id = ?
    `).run(ruleText.trim(), id);
    return res.changes > 0;
  }

  static deleteStrategyRule(id: string): boolean {
    const db = getDatabase();
    const res = db.prepare(`DELETE FROM strategy_rules WHERE id = ?`).run(id);
    return res.changes > 0;
  }

  static reorderStrategyRules(strategyId: string, ruleIds: string[]): boolean {
    const db = getDatabase();
    const updateOrderTx = db.transaction(() => {
      const stmt = db.prepare(`UPDATE strategy_rules SET rule_order = ? WHERE id = ? AND strategy_id = ?`);
      ruleIds.forEach((ruleId, index) => {
        stmt.run(index + 1, ruleId, strategyId);
      });
    });
    updateOrderTx();
    return true;
  }

  private static populateStrategyMetrics(strat: Strategy, filters?: { accountId?: string; fundedPhaseId?: string }): void {
    const db = getDatabase();
    
    // Get all trades associated with this strategy
    let tradesSql = `SELECT id, net_pnl, r_multiple, symbol FROM trades WHERE strategy_id = ?`;
    const tradeParams: any[] = [strat.id];
    if (filters?.accountId) {
      tradesSql += ` AND account_id = ?`;
      tradeParams.push(filters.accountId);
    }
    if (filters?.fundedPhaseId) {
      tradesSql += ` AND funded_phase_id = ?`;
      tradeParams.push(filters.fundedPhaseId);
    }

    const trades = db.prepare(tradesSql).all(...tradeParams) as { id: string; net_pnl: number; r_multiple: number | null; symbol: string }[];

    strat.trade_count = trades.length;
    if (trades.length === 0) {
      strat.win_rate = 0;
      strat.net_pnl = 0;
      strat.avg_r = 0;
      strat.profit_factor = 0;
      strat.avg_rule_compliance = 0;
      strat.all_rules_followed_win_rate = 0;
      strat.all_rules_followed_pnl = 0;
      strat.all_rules_followed_count = 0;
      strat.rules_violated_win_rate = 0;
      strat.rules_violated_pnl = 0;
      strat.rules_violated_count = 0;
      strat.most_violated_rule = 'None';
      strat.best_symbol = 'N/A';
      strat.worst_symbol = 'N/A';
      return;
    }

    const wins = trades.filter(t => Number(t.net_pnl) > 0);
    const losses = trades.filter(t => Number(t.net_pnl) < 0);
    strat.win_rate = (wins.length / trades.length) * 100;
    strat.net_pnl = trades.reduce((sum, t) => sum + Number(t.net_pnl), 0);

    const grossProfit = wins.reduce((sum, t) => sum + Number(t.net_pnl), 0);
    const grossLoss = Math.abs(losses.reduce((sum, t) => sum + Number(t.net_pnl), 0));
    strat.profit_factor = grossLoss > 0 ? grossProfit / grossLoss : (grossProfit > 0 ? 999.99 : 0);

    const rTrades = trades.filter(t => t.r_multiple !== null && !isNaN(Number(t.r_multiple)));
    strat.avg_r = rTrades.length > 0 ? rTrades.reduce((sum, t) => sum + Number(t.r_multiple), 0) / rTrades.length : 0;

    // Rule compliance calculation from trade_rule_results historical snapshot
    let ruleSql = `
      SELECT trr.trade_id, trr.rule_text_snapshot, trr.followed 
      FROM trade_rule_results trr
      JOIN trades t ON trr.trade_id = t.id
      WHERE trr.strategy_id = ?
    `;
    const ruleParams: any[] = [strat.id];
    if (filters?.accountId) {
      ruleSql += ` AND t.account_id = ?`;
      ruleParams.push(filters.accountId);
    }
    if (filters?.fundedPhaseId) {
      ruleSql += ` AND t.funded_phase_id = ?`;
      ruleParams.push(filters.fundedPhaseId);
    }

    const ruleResults = db.prepare(ruleSql).all(...ruleParams) as { trade_id: string; rule_text_snapshot: string; followed: number }[];

    if (ruleResults.length > 0) {
      const tradeGroups = new Map<string, { total: number; followed: number }>();
      const ruleViolationCounts = new Map<string, number>();

      ruleResults.forEach(r => {
        if (!tradeGroups.has(r.trade_id)) {
          tradeGroups.set(r.trade_id, { total: 0, followed: 0 });
        }
        const group = tradeGroups.get(r.trade_id)!;
        group.total++;
        if (r.followed === 1) {
          group.followed++;
        } else {
          ruleViolationCounts.set(r.rule_text_snapshot, (ruleViolationCounts.get(r.rule_text_snapshot) || 0) + 1);
        }
      });

      let totalCompliancePercent = 0;
      let allFollowedTrades: string[] = [];
      let violatedTrades: string[] = [];

      tradeGroups.forEach((val, tradeId) => {
        const comp = val.total > 0 ? (val.followed / val.total) * 100 : 0;
        totalCompliancePercent += comp;
        if (val.followed === val.total && val.total > 0) {
          allFollowedTrades.push(tradeId);
        } else {
          violatedTrades.push(tradeId);
        }
      });

      strat.avg_rule_compliance = totalCompliancePercent / tradeGroups.size;

      // Stats for all rules followed vs violated
      const allFollowedTradeObjs = trades.filter(t => allFollowedTrades.includes(t.id));
      const violatedTradeObjs = trades.filter(t => violatedTrades.includes(t.id));

      strat.all_rules_followed_count = allFollowedTradeObjs.length;
      strat.all_rules_followed_pnl = allFollowedTradeObjs.reduce((s, t) => s + Number(t.net_pnl), 0);
      strat.all_rules_followed_win_rate = allFollowedTradeObjs.length > 0
        ? (allFollowedTradeObjs.filter(t => Number(t.net_pnl) > 0).length / allFollowedTradeObjs.length) * 100
        : 0;

      strat.rules_violated_count = violatedTradeObjs.length;
      strat.rules_violated_pnl = violatedTradeObjs.reduce((s, t) => s + Number(t.net_pnl), 0);
      strat.rules_violated_win_rate = violatedTradeObjs.length > 0
        ? (violatedTradeObjs.filter(t => Number(t.net_pnl) > 0).length / violatedTradeObjs.length) * 100
        : 0;

      // Most violated rule
      let maxViolations = 0;
      let mostViolated = 'None';
      ruleViolationCounts.forEach((count, ruleText) => {
        if (count > maxViolations) {
          maxViolations = count;
          mostViolated = `${ruleText} (${count}x)`;
        }
      });
      strat.most_violated_rule = mostViolated;
    } else {
      strat.avg_rule_compliance = 0;
      strat.all_rules_followed_count = 0;
      strat.all_rules_followed_pnl = 0;
      strat.all_rules_followed_win_rate = 0;
      strat.rules_violated_count = 0;
      strat.rules_violated_pnl = 0;
      strat.rules_violated_win_rate = 0;
      strat.most_violated_rule = 'None';
    }

    // Best & worst performing symbols
    const symbolPnL = new Map<string, number>();
    trades.forEach(t => {
      symbolPnL.set(t.symbol, (symbolPnL.get(t.symbol) || 0) + Number(t.net_pnl));
    });

    let bestSym = 'N/A';
    let maxPnl = -Infinity;
    let worstSym = 'N/A';
    let minPnl = Infinity;

    symbolPnL.forEach((pnl, sym) => {
      if (pnl > maxPnl) {
        maxPnl = pnl;
        bestSym = `${sym} (+$${pnl.toFixed(2)})`;
      }
      if (pnl < minPnl) {
        minPnl = pnl;
        worstSym = `${sym} ($${pnl.toFixed(2)})`;
      }
    });

    strat.best_symbol = bestSym;
    strat.worst_symbol = worstSym;
  }
}
