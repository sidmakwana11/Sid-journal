import { getDatabase } from '../connection';
import { randomUUID } from 'crypto';

export interface Note {
  id: string;
  title: string;
  content: string;
  category: string;
  color?: string;
  is_pinned: number; // 0 or 1
  pinned_at: string | null;
  created_at: string;
  updated_at: string;
}

export class NotesRepository {
  private db = getDatabase();
  private static MAX_PINNED = 5;

  getPinnedCount(): number {
    const row = this.db.prepare('SELECT COUNT(*) as count FROM notes WHERE is_pinned = 1').get() as { count: number };
    return row?.count || 0;
  }

  getAll(filters?: { category?: string; search?: string; pinnedOnly?: boolean }): Note[] {
    let query = 'SELECT * FROM notes WHERE 1=1';
    const params: any[] = [];

    if (filters?.pinnedOnly) {
      query += ' AND is_pinned = 1';
    }

    if (filters?.category && filters.category !== 'all') {
      query += ' AND category = ?';
      params.push(filters.category);
    }

    if (filters?.search && filters.search.trim()) {
      query += ' AND (title LIKE ? OR content LIKE ? OR category LIKE ?)';
      const term = `%${filters.search.trim()}%`;
      params.push(term, term, term);
    }

    // Sort order: pinned notes first (by pinned_at desc), then non-pinned notes by updated_at desc
    query += ' ORDER BY is_pinned DESC, CASE WHEN is_pinned = 1 THEN pinned_at ELSE NULL END DESC, updated_at DESC';

    return this.db.prepare(query).all(...params) as Note[];
  }

  getById(id: string): Note | null {
    const row = this.db.prepare('SELECT * FROM notes WHERE id = ?').get(id) as Note | undefined;
    return row || null;
  }

  create(data: {
    title: string;
    content: string;
    category?: string;
    color?: string;
    is_pinned?: boolean;
  }): Note {
    const shouldPin = Boolean(data.is_pinned);
    
    if (shouldPin) {
      const currentPinned = this.getPinnedCount();
      if (currentPinned >= NotesRepository.MAX_PINNED) {
        throw new Error(`Maximum ${NotesRepository.MAX_PINNED} pinned notes allowed. Please unpin an existing note first.`);
      }
    }

    const id = `note_${randomUUID().replace(/-/g, '').substring(0, 16)}`;
    const category = data.category || 'General';
    const color = data.color || '#38bdf8';
    const isPinned = shouldPin ? 1 : 0;
    const pinnedAt = shouldPin ? new Date().toISOString() : null;

    this.db.prepare(`
      INSERT INTO notes (id, title, content, category, color, is_pinned, pinned_at, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `).run(id, data.title.trim(), data.content, category, color, isPinned, pinnedAt);

    return this.getById(id)!;
  }

  update(
    id: string,
    updates: Partial<{
      title: string;
      content: string;
      category: string;
      color: string;
      is_pinned: boolean;
    }>
  ): Note {
    const existing = this.getById(id);
    if (!existing) {
      throw new Error(`Note with id ${id} not found`);
    }

    if (updates.is_pinned !== undefined) {
      const targetPin = Boolean(updates.is_pinned);
      if (targetPin && existing.is_pinned === 0) {
        const currentPinned = this.getPinnedCount();
        if (currentPinned >= NotesRepository.MAX_PINNED) {
          throw new Error(`Maximum ${NotesRepository.MAX_PINNED} pinned notes allowed. Please unpin an existing note first.`);
        }
      }
    }

    const fields: string[] = [];
    const values: any[] = [];

    if (updates.title !== undefined) {
      fields.push('title = ?');
      values.push(updates.title.trim());
    }
    if (updates.content !== undefined) {
      fields.push('content = ?');
      values.push(updates.content);
    }
    if (updates.category !== undefined) {
      fields.push('category = ?');
      values.push(updates.category);
    }
    if (updates.color !== undefined) {
      fields.push('color = ?');
      values.push(updates.color);
    }
    if (updates.is_pinned !== undefined) {
      fields.push('is_pinned = ?');
      fields.push('pinned_at = ?');
      const isPin = updates.is_pinned ? 1 : 0;
      values.push(isPin);
      values.push(isPin ? (existing.pinned_at || new Date().toISOString()) : null);
    }

    fields.push("updated_at = datetime('now')");

    if (fields.length > 0) {
      values.push(id);
      this.db.prepare(`UPDATE notes SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    }

    return this.getById(id)!;
  }

  togglePin(id: string): { is_pinned: boolean; pinned_count: number } {
    const existing = this.getById(id);
    if (!existing) {
      throw new Error(`Note with id ${id} not found`);
    }

    const newPinState = existing.is_pinned === 1 ? 0 : 1;

    if (newPinState === 1) {
      const currentPinned = this.getPinnedCount();
      if (currentPinned >= NotesRepository.MAX_PINNED) {
        throw new Error(`Maximum ${NotesRepository.MAX_PINNED} pinned notes allowed. Please unpin an existing note first.`);
      }
    }

    const pinnedAt = newPinState === 1 ? new Date().toISOString() : null;

    this.db.prepare(`
      UPDATE notes 
      SET is_pinned = ?, pinned_at = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(newPinState, pinnedAt, id);

    return {
      is_pinned: newPinState === 1,
      pinned_count: this.getPinnedCount()
    };
  }

  delete(id: string): boolean {
    const res = this.db.prepare('DELETE FROM notes WHERE id = ?').run(id);
    return res.changes > 0;
  }
}
