import { getDatabase } from '../connection';
import crypto from 'crypto';

export interface TradeRuleResult {
  id: string;
  trade_id: string;
  strategy_id: string;
  strategy_rule_id?: string;
  rule_text_snapshot: string;
  rule_order_snapshot: number;
  followed: number; // 0 or 1
  created_at?: string;
  updated_at?: string;
}

export class RuleResultRepository {
  static getTradeRuleResults(tradeId: string): TradeRuleResult[] {
    const db = getDatabase();
    return db.prepare(`
      SELECT * FROM trade_rule_results 
      WHERE trade_id = ? 
      ORDER BY rule_order_snapshot ASC
    `).all(tradeId) as TradeRuleResult[];
  }

  static saveTradeRuleResults(
    tradeId: string, 
    strategyId: string, 
    rules: { strategyRuleId?: string; ruleText: string; ruleOrder: number; followed: boolean | number }[]
  ): void {
    const db = getDatabase();
    const saveTx = db.transaction(() => {
      // Clear existing snapshots for this trade
      db.prepare(`DELETE FROM trade_rule_results WHERE trade_id = ?`).run(tradeId);

      const stmt = db.prepare(`
        INSERT INTO trade_rule_results (
          id, trade_id, strategy_id, strategy_rule_id, 
          rule_text_snapshot, rule_order_snapshot, followed
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      rules.forEach(r => {
        const id = `trr_${crypto.randomBytes(6).toString('hex')}`;
        stmt.run(
          id,
          tradeId,
          strategyId,
          r.strategyRuleId || null,
          r.ruleText,
          r.ruleOrder,
          r.followed ? 1 : 0
        );
      });
    });

    saveTx();
  }
}
