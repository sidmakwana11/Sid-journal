import { getDatabase } from '../connection';
import crypto from 'crypto';

export interface Tag {
  id: string;
  name: string;
  color: string;
  created_at?: string;
}

export interface Mistake {
  id: string;
  name: string;
  created_at?: string;
}

export class TagRepository {
  static getTags(): Tag[] {
    const db = getDatabase();
    return db.prepare(`SELECT * FROM tags ORDER BY name ASC`).all() as Tag[];
  }

  static createTag(name: string, color: string = '#38bdf8'): Tag {
    const db = getDatabase();
    const id = `tag_${crypto.randomBytes(6).toString('hex')}`;
    db.prepare(`
      INSERT OR IGNORE INTO tags (id, name, color) VALUES (?, ?, ?)
    `).run(id, name.trim(), color);

    return db.prepare(`SELECT * FROM tags WHERE name = ?`).get(name.trim()) as Tag;
  }

  static getMistakes(): Mistake[] {
    const db = getDatabase();
    return db.prepare(`SELECT * FROM mistakes ORDER BY name ASC`).all() as Mistake[];
  }

  static createMistake(name: string): Mistake {
    const db = getDatabase();
    const id = `mistake_${crypto.randomBytes(6).toString('hex')}`;
    db.prepare(`
      INSERT OR IGNORE INTO mistakes (id, name) VALUES (?, ?)
    `).run(id, name.trim());

    return db.prepare(`SELECT * FROM mistakes WHERE name = ?`).get(name.trim()) as Mistake;
  }

  static getTradeTags(tradeId: string): Tag[] {
    const db = getDatabase();
    return db.prepare(`
      SELECT t.* FROM tags t
      JOIN trade_tags tt ON t.id = tt.tag_id
      WHERE tt.trade_id = ?
    `).all(tradeId) as Tag[];
  }

  static setTradeTags(tradeId: string, tagNamesOrIds: string[]): void {
    const db = getDatabase();
    const setTagsTx = db.transaction(() => {
      db.prepare(`DELETE FROM trade_tags WHERE trade_id = ?`).run(tradeId);

      const insertStmt = db.prepare(`
        INSERT OR IGNORE INTO trade_tags (trade_id, tag_id) VALUES (?, ?)
      `);

      for (const item of tagNamesOrIds) {
        let tag = db.prepare(`SELECT id FROM tags WHERE id = ? OR name = ?`).get(item, item) as { id: string } | undefined;
        if (!tag && item.trim()) {
          const newTagId = `tag_${crypto.randomBytes(6).toString('hex')}`;
          db.prepare(`INSERT INTO tags (id, name) VALUES (?, ?)`).run(newTagId, item.trim());
          tag = { id: newTagId };
        }
        if (tag) {
          insertStmt.run(tradeId, tag.id);
        }
      }
    });

    setTagsTx();
  }

  static getTradeMistakes(tradeId: string): Mistake[] {
    const db = getDatabase();
    return db.prepare(`
      SELECT m.* FROM mistakes m
      JOIN trade_mistakes tm ON m.id = tm.mistake_id
      WHERE tm.trade_id = ?
    `).all(tradeId) as Mistake[];
  }

  static setTradeMistakes(tradeId: string, mistakeNamesOrIds: string[]): void {
    const db = getDatabase();
    const setMistakesTx = db.transaction(() => {
      db.prepare(`DELETE FROM trade_mistakes WHERE trade_id = ?`).run(tradeId);

      const insertStmt = db.prepare(`
        INSERT OR IGNORE INTO trade_mistakes (trade_id, mistake_id) VALUES (?, ?)
      `);

      for (const item of mistakeNamesOrIds) {
        let mistake = db.prepare(`SELECT id FROM mistakes WHERE id = ? OR name = ?`).get(item, item) as { id: string } | undefined;
        if (!mistake && item.trim()) {
          const newId = `mistake_${crypto.randomBytes(6).toString('hex')}`;
          db.prepare(`INSERT INTO mistakes (id, name) VALUES (?, ?)`).run(newId, item.trim());
          mistake = { id: newId };
        }
        if (mistake) {
          insertStmt.run(tradeId, mistake.id);
        }
      }
    });

    setMistakesTx();
  }
}
