import { getDatabase } from '../connection';
import crypto from 'crypto';

export interface MT5Connection {
  id: string;
  name: string;
  account_number?: string;
  broker?: string;
  server?: string;
  connection_type: 'mock' | 'local_bridge' | 'socket';
  status: 'CONNECTED' | 'DISCONNECTED' | 'SYNCING' | 'ERROR' | 'NOT CONFIGURED' | 'DEVELOPMENT MODE';
  last_sync_time?: string;
  last_sync_result?: string;
  auto_sync_enabled: number;
  sync_interval_minutes: number;
  created_at?: string;
  imported_trades_count?: number;
}

export class SettingsRepository {
  static getSettings(): Record<string, string> {
    const db = getDatabase();
    const rows = db.prepare(`SELECT key, value FROM settings`).all() as { key: string; value: string }[];
    const result: Record<string, string> = {};
    rows.forEach(r => {
      result[r.key] = r.value;
    });
    return result;
  }

  static getSetting(key: string, defaultValue: string = ''): string {
    const db = getDatabase();
    const row = db.prepare(`SELECT value FROM settings WHERE key = ?`).get(key) as { value: string } | undefined;
    return row ? row.value : defaultValue;
  }

  static setSetting(key: string, value: string): void {
    const db = getDatabase();
    db.prepare(`
      INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
    `).run(key, value);
  }

  static getMT5Connections(): MT5Connection[] {
    const db = getDatabase();
    const rows = db.prepare(`
      SELECT mc.*,
        (SELECT COUNT(*) FROM trades t WHERE t.mt5_connection_id = mc.id) as imported_trades_count
      FROM mt5_connections mc
      ORDER BY mc.created_at ASC
    `).all() as MT5Connection[];

    return rows;
  }

  static getMT5Connection(id: string): MT5Connection | null {
    const db = getDatabase();
    const row = db.prepare(`
      SELECT mc.*,
        (SELECT COUNT(*) FROM trades t WHERE t.mt5_connection_id = mc.id) as imported_trades_count
      FROM mt5_connections mc
      WHERE mc.id = ?
    `).get(id) as MT5Connection | undefined;

    return row || null;
  }

  static createMT5Connection(data: Partial<MT5Connection>): MT5Connection {
    const db = getDatabase();
    const id = data.id || `mt5_${crypto.randomBytes(6).toString('hex')}`;
    const connType = data.connection_type || 'mock';
    const status = connType === 'mock' ? 'DEVELOPMENT MODE' : 'NOT CONFIGURED';

    db.prepare(`
      INSERT INTO mt5_connections (
        id, name, account_number, broker, server, connection_type,
        status, auto_sync_enabled, sync_interval_minutes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      data.name || 'MT5 Account',
      data.account_number || '',
      data.broker || '',
      data.server || '',
      connType,
      status,
      data.auto_sync_enabled ? 1 : 0,
      data.sync_interval_minutes || 5
    );

    return this.getMT5Connection(id)!;
  }

  static updateMT5Connection(id: string, data: Partial<MT5Connection>): MT5Connection | null {
    const db = getDatabase();
    db.prepare(`
      UPDATE mt5_connections
      SET name = COALESCE(?, name),
          account_number = COALESCE(?, account_number),
          broker = COALESCE(?, broker),
          server = COALESCE(?, server),
          connection_type = COALESCE(?, connection_type),
          status = COALESCE(?, status),
          last_sync_time = COALESCE(?, last_sync_time),
          last_sync_result = COALESCE(?, last_sync_result),
          auto_sync_enabled = COALESCE(?, auto_sync_enabled),
          sync_interval_minutes = COALESCE(?, sync_interval_minutes)
      WHERE id = ?
    `).run(
      data.name,
      data.account_number,
      data.broker,
      data.server,
      data.connection_type,
      data.status,
      data.last_sync_time,
      data.last_sync_result,
      data.auto_sync_enabled !== undefined ? (data.auto_sync_enabled ? 1 : 0) : null,
      data.sync_interval_minutes,
      id
    );

    return this.getMT5Connection(id);
  }

  static deleteMT5Connection(id: string): boolean {
    const db = getDatabase();
    const res = db.prepare(`DELETE FROM mt5_connections WHERE id = ?`).run(id);
    return res.changes > 0;
  }

  static logSyncRecord(
    connectionId: string,
    status: string,
    imported: number,
    skipped: number,
    error?: string,
    metadata?: {
      accountName?: string;
      accountNumber?: string;
      server?: string;
      tradesFetched?: number;
      durationMs?: number;
    }
  ): void {
    const db = getDatabase();
    const id = `sync_${crypto.randomBytes(6).toString('hex')}`;
    const fetched = metadata?.tradesFetched ?? (imported + skipped);
    const duration = metadata?.durationMs ?? 0;

    db.prepare(`
      INSERT INTO sync_records (
        id, mt5_connection_id, account_name, account_number, server,
        timestamp, status, trades_fetched, trades_imported, duplicates_skipped, duration_ms, error_message
      ) VALUES (?, ?, ?, ?, ?, datetime('now'), ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      connectionId,
      metadata?.accountName || null,
      metadata?.accountNumber || null,
      metadata?.server || null,
      status,
      fetched,
      imported,
      skipped,
      duration,
      error || null
    );
  }

  static getSyncLogs(limit: number = 50): Array<{
    id: string;
    mt5_connection_id: string;
    account_name?: string;
    account_number?: string;
    server?: string;
    timestamp: string;
    status: string;
    trades_fetched: number;
    trades_imported: number;
    duplicates_skipped: number;
    duration_ms: number;
    error_message?: string;
  }> {
    const db = getDatabase();
    const rows = db.prepare(`
      SELECT sr.*, mc.name as connection_name, mc.broker as connection_broker, mc.server as connection_server
      FROM sync_records sr
      LEFT JOIN mt5_connections mc ON sr.mt5_connection_id = mc.id
      ORDER BY sr.timestamp DESC
      LIMIT ?
    `).all(limit) as any[];

    return rows.map(r => ({
      id: r.id,
      mt5_connection_id: r.mt5_connection_id,
      account_name: r.account_name || r.connection_name || 'MT5 Account',
      account_number: r.account_number || '',
      server: r.server || r.connection_server || '',
      timestamp: r.timestamp,
      status: r.status,
      trades_fetched: r.trades_fetched || 0,
      trades_imported: r.trades_imported || 0,
      duplicates_skipped: r.duplicates_skipped || 0,
      duration_ms: r.duration_ms || 0,
      error_message: r.error_message || undefined
    }));
  }

  static clearSyncLogs(): boolean {
    const db = getDatabase();
    const res = db.prepare(`DELETE FROM sync_records`).run();
    return res.changes > 0;
  }
}

