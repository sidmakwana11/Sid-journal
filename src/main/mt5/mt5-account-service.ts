import { getDatabase } from '../database/connection';
import { SettingsRepository, MT5Connection } from '../database/repositories/settings-repo';
import { MT5AccountPayload } from './types';

export class Mt5AccountService {
  /**
   * Updates account data in SQLite from MT5 payload.
   * Updates balance, equity, margin in linked personal accounts, funded phases, and mt5_connections.
   */
  static handleAccountUpdate(payload: MT5AccountPayload): {
    success: boolean;
    connection: MT5Connection;
    linkedAccountId?: string;
    linkedPhaseId?: string;
    message: string;
  } {
    const db = getDatabase();
    const loginStr = String(payload.login || '').trim();
    const serverStr = String(payload.server || '').trim();
    const brokerStr = String(payload.broker || payload.company || serverStr.split('-')[0] || 'MT5 Broker').trim();
    const balance = typeof payload.balance === 'number' ? payload.balance : Number(payload.balance) || 0;
    const equity = typeof payload.equity === 'number' ? payload.equity : (Number(payload.equity) || balance);
    const currency = payload.currency || 'USD';

    if (!loginStr) {
      throw new Error('Missing login/account number in MT5 account payload');
    }

    const cleanServer = serverStr || '';
    const cleanLogin = loginStr;
    const connId = `mt5_${cleanLogin}_${cleanServer.toLowerCase().replace(/[^a-z0-9]/g, '_') || 'default'}`;

    // 1. Find or create mt5_connection record
    let conn = db.prepare(`SELECT * FROM mt5_connections WHERE id = ? OR (account_number = ? AND LOWER(COALESCE(server, '')) = LOWER(?)) LIMIT 1`).get(
      connId,
      cleanLogin,
      cleanServer
    ) as MT5Connection | undefined;

    const connName = `${brokerStr} #${loginStr}${serverStr ? ` (${serverStr})` : ''}`;

    if (!conn) {
      conn = SettingsRepository.createMT5Connection({
        id: connId,
        name: connName,
        broker: brokerStr,
        server: serverStr,
        account_number: loginStr,
        connection_type: 'local_bridge',
        status: 'CONNECTED',
        auto_sync_enabled: 1,
        last_sync_time: new Date().toISOString(),
        last_sync_result: `Connected: Balance $${balance.toFixed(2)}`
      });
    } else {
      conn = SettingsRepository.updateMT5Connection(conn.id, {
        name: connName,
        broker: brokerStr || conn.broker,
        server: serverStr || conn.server,
        status: 'CONNECTED',
        last_sync_time: new Date().toISOString(),
        last_sync_result: `Active: Balance $${balance.toFixed(2)}`
      })!;
    }

    let linkedAccountId: string | undefined;
    let linkedPhaseId: string | undefined;

    // 2. Check if a funded phase or parent funded account matches this account number or MT5 connection
    const matchedPhase = db.prepare(`
      SELECT id FROM funded_phases WHERE account_number = ? OR mt5_connection_id = ? LIMIT 1
    `).get(loginStr, conn.id) as { id: string } | undefined;

    const matchedFundedAcc = db.prepare(`
      SELECT id FROM funded_accounts WHERE account_number = ? OR mt5_connection_id = ? LIMIT 1
    `).get(loginStr, conn.id) as { id: string } | undefined;

    if (matchedPhase) {
      linkedPhaseId = matchedPhase.id;
      const netPnlRow = db.prepare(`SELECT COALESCE(SUM(net_pnl), 0) as net_pnl FROM trades WHERE funded_phase_id = ?`).get(matchedPhase.id) as { net_pnl: number };
      const netPnl = Number(netPnlRow?.net_pnl || 0);
      const computedStarting = balance - netPnl;

      db.prepare(`
        UPDATE funded_phases 
        SET starting_balance = ?, mt5_connection_id = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(computedStarting, conn.id, matchedPhase.id);
    } else if (matchedFundedAcc) {
      db.prepare(`UPDATE funded_accounts SET mt5_connection_id = ?, currency = COALESCE(currency, ?), updated_at = datetime('now') WHERE id = ?`).run(conn.id, currency, matchedFundedAcc.id);
      const firstPhase = db.prepare(`SELECT id FROM funded_phases WHERE funded_account_id = ? ORDER BY created_at ASC LIMIT 1`).get(matchedFundedAcc.id) as { id: string } | undefined;
      if (firstPhase) {
        linkedPhaseId = firstPhase.id;
        const netPnlRow = db.prepare(`SELECT COALESCE(SUM(net_pnl), 0) as net_pnl FROM trades WHERE funded_phase_id = ?`).get(firstPhase.id) as { net_pnl: number };
        const netPnl = Number(netPnlRow?.net_pnl || 0);
        const computedStarting = balance - netPnl;
        db.prepare(`UPDATE funded_phases SET starting_balance = ?, mt5_connection_id = ?, updated_at = datetime('now') WHERE id = ?`).run(computedStarting, conn.id, firstPhase.id);
      }
    } else {
      // 3. Check personal accounts ONLY if not a funded account
      const matchedAccount = db.prepare(`
        SELECT id FROM accounts WHERE account_number = ? OR mt5_connection_id = ? LIMIT 1
      `).get(loginStr, conn.id) as { id: string } | undefined;

      if (matchedAccount) {
        linkedAccountId = matchedAccount.id;
        const netPnlRow = db.prepare(`SELECT COALESCE(SUM(net_pnl), 0) as net_pnl FROM trades WHERE account_id = ?`).get(matchedAccount.id) as { net_pnl: number };
        const netPnl = Number(netPnlRow?.net_pnl || 0);
        const computedInitial = balance - netPnl;

        db.prepare(`
          UPDATE accounts 
          SET initial_balance = ?, current_balance = ?, equity = ?, mt5_connection_id = ?, currency = COALESCE(currency, ?), broker = COALESCE(broker, ?), updated_at = datetime('now')
          WHERE id = ?
        `).run(computedInitial, balance, equity, conn.id, currency, brokerStr, matchedAccount.id);
      }
    }

    return {
      success: true,
      connection: conn,
      linkedAccountId,
      linkedPhaseId,
      message: `Updated MT5 account #${loginStr} (${brokerStr}) - Balance: $${balance.toFixed(2)}, Equity: $${equity.toFixed(2)}`
    };
  }

  /**
   * Helper to find matching account/phase for a trade or position
   */
  static findMatchingWorkspace(login?: string | number, broker?: string): {
    connectionId?: string;
    accountId?: string;
    fundedPhaseId?: string;
  } {
    const db = getDatabase();
    const loginStr = login ? String(login).trim() : '';

    if (!loginStr) {
      // Return default account if any
      const defaultAcc = db.prepare(`SELECT id, mt5_connection_id FROM accounts LIMIT 1`).get() as { id: string; mt5_connection_id?: string } | undefined;
      return { accountId: defaultAcc?.id, connectionId: defaultAcc?.mt5_connection_id };
    }

    // Check personal accounts
    const acc = db.prepare(`SELECT id, mt5_connection_id FROM accounts WHERE account_number = ? LIMIT 1`).get(loginStr) as { id: string; mt5_connection_id?: string } | undefined;
    if (acc) {
      return { accountId: acc.id, connectionId: acc.mt5_connection_id };
    }

    // Check funded phases
    const phase = db.prepare(`SELECT id, mt5_connection_id FROM funded_phases WHERE account_number = ? LIMIT 1`).get(loginStr) as { id: string; mt5_connection_id?: string } | undefined;
    if (phase) {
      return { fundedPhaseId: phase.id, connectionId: phase.mt5_connection_id };
    }

    // Check funded accounts
    const fundedAcc = db.prepare(`SELECT id, mt5_connection_id FROM funded_accounts WHERE account_number = ? LIMIT 1`).get(loginStr) as { id: string; mt5_connection_id?: string } | undefined;
    if (fundedAcc) {
      const firstPhase = db.prepare(`SELECT id FROM funded_phases WHERE funded_account_id = ? ORDER BY created_at ASC LIMIT 1`).get(fundedAcc.id) as { id: string } | undefined;
      return { fundedPhaseId: firstPhase?.id, connectionId: fundedAcc.mt5_connection_id };
    }

    // Check MT5 connections
    const conn = db.prepare(`SELECT id FROM mt5_connections WHERE account_number = ? LIMIT 1`).get(loginStr) as { id: string } | undefined;
    if (conn) {
      // Find linked account or phase
      const linkedAcc = db.prepare(`SELECT id FROM accounts WHERE mt5_connection_id = ? LIMIT 1`).get(conn.id) as { id: string } | undefined;
      const linkedPhase = db.prepare(`SELECT id FROM funded_phases WHERE mt5_connection_id = ? LIMIT 1`).get(conn.id) as { id: string } | undefined;
      let phaseId = linkedPhase?.id;
      if (!phaseId && !linkedAcc) {
        const linkedFundedAcc = db.prepare(`SELECT id FROM funded_accounts WHERE mt5_connection_id = ? LIMIT 1`).get(conn.id) as { id: string } | undefined;
        if (linkedFundedAcc) {
          const firstPh = db.prepare(`SELECT id FROM funded_phases WHERE funded_account_id = ? ORDER BY created_at ASC LIMIT 1`).get(linkedFundedAcc.id) as { id: string } | undefined;
          phaseId = firstPh?.id;
        }
      }
      return {
        connectionId: conn.id,
        accountId: linkedAcc?.id,
        fundedPhaseId: phaseId
      };
    }

    return {};
  }
}
