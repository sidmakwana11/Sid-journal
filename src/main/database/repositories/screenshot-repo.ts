import { getDatabase } from '../connection';
import crypto from 'crypto';

export type TimeframeTag = 'htf' | 'entry' | 'outcome' | 'custom' | string;

export interface TradeScreenshot {
  id: string;
  trade_id: string;
  filename: string;
  relative_path: string;
  file_size: number;
  mime_type: string;
  timeframe_tag: TimeframeTag;
  caption?: string;
  sort_order?: number;
  created_at?: string;
  data_url?: string; // Loaded dynamically if needed
}

export class ScreenshotRepository {
  static getAllScreenshots(tradeId: string): TradeScreenshot[] {
    const db = getDatabase();
    const rows = db.prepare(`
      SELECT * FROM trade_screenshots 
      WHERE trade_id = ? 
      ORDER BY 
        CASE timeframe_tag 
          WHEN 'htf' THEN 1 
          WHEN 'entry' THEN 2 
          WHEN 'outcome' THEN 3 
          ELSE 4 
        END,
        sort_order ASC, 
        created_at ASC
    `).all(tradeId) as TradeScreenshot[];

    return rows || [];
  }

  static getScreenshot(tradeId: string, timeframeTag?: string): TradeScreenshot | null {
    const db = getDatabase();
    if (timeframeTag) {
      const row = db.prepare(`
        SELECT * FROM trade_screenshots WHERE trade_id = ? AND timeframe_tag = ? LIMIT 1
      `).get(tradeId, timeframeTag) as TradeScreenshot | undefined;
      return row || null;
    }

    // Default: return first screenshot (prioritizing entry -> htf -> outcome -> custom)
    const row = db.prepare(`
      SELECT * FROM trade_screenshots 
      WHERE trade_id = ? 
      ORDER BY 
        CASE timeframe_tag 
          WHEN 'entry' THEN 1 
          WHEN 'htf' THEN 2 
          WHEN 'outcome' THEN 3 
          ELSE 4 
        END,
        created_at ASC 
      LIMIT 1
    `).get(tradeId) as TradeScreenshot | undefined;

    return row || null;
  }

  static getScreenshotById(id: string): TradeScreenshot | null {
    const db = getDatabase();
    const row = db.prepare(`
      SELECT * FROM trade_screenshots WHERE id = ?
    `).get(id) as TradeScreenshot | undefined;
    return row || null;
  }

  static saveScreenshot(
    tradeId: string, 
    filename: string, 
    relativePath: string, 
    fileSize: number, 
    mimeType: string,
    timeframeTag: string = 'entry',
    caption?: string
  ): TradeScreenshot {
    const db = getDatabase();
    const id = `ss_${crypto.randomBytes(6).toString('hex')}`;

    const saveTx = db.transaction(() => {
      // If timeframeTag is a designated unique slot ('htf', 'entry', 'outcome'), replace previous in that slot
      if (['htf', 'entry', 'outcome'].includes(timeframeTag)) {
        db.prepare(`DELETE FROM trade_screenshots WHERE trade_id = ? AND timeframe_tag = ?`).run(tradeId, timeframeTag);
      }

      db.prepare(`
        INSERT INTO trade_screenshots (id, trade_id, filename, relative_path, file_size, mime_type, timeframe_tag, caption, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)
      `).run(id, tradeId, filename, relativePath, fileSize, mimeType, timeframeTag, caption || null);
    });

    saveTx();
    return this.getScreenshotById(id)!;
  }

  static updateScreenshot(
    id: string, 
    updates: { timeframe_tag?: string; caption?: string; sort_order?: number }
  ): boolean {
    const db = getDatabase();
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.timeframe_tag !== undefined) {
      fields.push('timeframe_tag = ?');
      values.push(updates.timeframe_tag);
    }
    if (updates.caption !== undefined) {
      fields.push('caption = ?');
      values.push(updates.caption);
    }
    if (updates.sort_order !== undefined) {
      fields.push('sort_order = ?');
      values.push(updates.sort_order);
    }

    if (fields.length === 0) return false;

    values.push(id);
    const res = db.prepare(`UPDATE trade_screenshots SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return res.changes > 0;
  }

  static deleteScreenshotById(id: string): boolean {
    const db = getDatabase();
    const res = db.prepare(`DELETE FROM trade_screenshots WHERE id = ?`).run(id);
    return res.changes > 0;
  }

  static deleteScreenshot(tradeId: string): boolean {
    const db = getDatabase();
    const res = db.prepare(`DELETE FROM trade_screenshots WHERE trade_id = ?`).run(tradeId);
    return res.changes > 0;
  }
}
