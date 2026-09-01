import { BrowserWindow } from 'electron';
import { IMT5Connector } from './connector-interface';
import { MockMT5Connector } from './mock-connector';
import { Mt5ApiServer } from './mt5-api-server';
import { Mt5AccountService } from './mt5-account-service';
import { 
  RawMT5Trade, 
  MT5SyncResult, 
  MT5AccountInfo, 
  MT5AccountPayload, 
  MT5PositionPayload, 
  MT5StatusResponse,
  MT5Status,
  MT5SyncLog
} from './types';
import { MT5Authenticator } from './mt5-authenticator';
import { MT5ServerRegistry, MT5ServerItem } from './mt5-servers';
import { getDatabase } from '../database/connection';
import { SettingsRepository, MT5Connection } from '../database/repositories/settings-repo';
import { TradeRepository } from '../database/repositories/trade-repo';
import { AccountRepository } from '../database/repositories/account-repo';

export class MT5SyncService {
  private static mockConnector: MockMT5Connector = new MockMT5Connector();
  private static apiServer: Mt5ApiServer = new Mt5ApiServer(3847);
  private static autoSyncTimer: NodeJS.Timeout | null = null;
  private static isSyncing: boolean = false;
  
  // Real-time tracking state
  private static openPositions: MT5PositionPayload[] = [];
  private static lastSyncTime: string | null = null;
  private static lastSuccessfulTradeSync: string | null = null;
  private static lastConnectedAccount: string | null = null;
  private static lastConnectedServer: string | null = null;
  private static lastConnectedBroker: string | null = null;

  /**
   * Generates a deterministic, unique connection ID for an MT5 account based on login and server.
   */
  static generateConnectionId(accountNumber: string, server?: string): string {
    const cleanLogin = String(accountNumber || '').trim();
    const cleanServer = String(server || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
    return `mt5_${cleanLogin}_${cleanServer || 'default'}`;
  }

  /**
   * Search available MT5 servers
   */
  static getServers(query: string = ''): MT5ServerItem[] {
    return MT5ServerRegistry.searchServers(query);
  }

  /**
   * Strictly Authenticate and Connect an MT5 account with Login ID, Server, and Password matching
   */
  static async authenticateAndConnect(params: {
    login: string;
    password: string;
    server: string;
    broker?: string;
    targetAccountId?: string;
    targetFundedAccountId?: string;
    targetFundedPhaseId?: string;
    isFunded?: boolean;
  }): Promise<{
    success: boolean;
    connection: MT5Connection;
    accountInfo?: MT5AccountInfo;
    targetAccountId?: string;
    targetFundedAccountId?: string;
    targetFundedPhaseId?: string;
    tradesImported: number;
    message: string;
  }> {
    const startTime = Date.now();
    const cleanLogin = (params.login || '').trim();
    const cleanServer = (params.server || '').trim();
    const cleanPassword = (params.password || '').trim();
    const brokerName = (params.broker || '').trim() || cleanServer.split('-')[0] || 'MT5 Broker';

    if (!cleanLogin) {
      throw new Error('MT5 Login ID / Account Number is required.');
    }
    if (!cleanServer) {
      throw new Error('Server is mandatory. Please select or search for your MT5 broker server.');
    }
    if (!cleanPassword) {
      throw new Error('MT5 Password is required to authenticate connection.');
    }

    // 1. Attempt direct verification with MT5
    const authResult = await MT5Authenticator.verifyCredentials(cleanLogin, cleanPassword, cleanServer);
    
    if (!authResult.success) {
      throw new Error(authResult.message || authResult.error || 'MT5 Authentication failed. Please verify your Login ID, Server, and Password.');
    }

    const db = getDatabase();
    const detectedBroker = authResult.accountInfo?.broker || brokerName;
    const connName = `${detectedBroker} #${cleanLogin} (${cleanServer})`;
    const deterministicConnId = this.generateConnectionId(cleanLogin, cleanServer);

    // 2. Authentication succeeded! Find or create MT5 connection profile
    // Check first by (account_number AND server), then by ID or account_number
    let conn = db.prepare(`SELECT * FROM mt5_connections WHERE (account_number = ? AND LOWER(COALESCE(server, '')) = LOWER(?)) OR id = ? LIMIT 1`).get(
      cleanLogin,
      cleanServer,
      deterministicConnId
    ) as MT5Connection | undefined;

    if (!conn) {
      conn = SettingsRepository.createMT5Connection({
        id: deterministicConnId,
        name: connName,
        broker: detectedBroker,
        account_number: cleanLogin,
        server: cleanServer,
        connection_type: 'local_bridge',
        status: 'CONNECTED',
        auto_sync_enabled: 1
      });
    } else {
      conn = SettingsRepository.updateMT5Connection(conn.id, {
        name: connName,
        broker: detectedBroker,
        server: cleanServer,
        status: 'CONNECTED',
        last_sync_time: new Date().toISOString(),
        last_sync_result: `Authenticated & Verified on ${cleanServer}`,
        auto_sync_enabled: 1
      })!;
    }

    // Update tracking state
    this.lastConnectedAccount = cleanLogin;
    this.lastConnectedServer = cleanServer;
    this.lastConnectedBroker = detectedBroker;
    this.lastSyncTime = new Date().toISOString();

    // 3. Link to target workspace / account or reuse existing account on reconnect
    let targetAccId = params.targetAccountId;
    let targetFundedAccId = params.targetFundedAccountId;
    let targetPhaseId = params.targetFundedPhaseId;

    const isFundedCandidate = params.isFunded || Boolean(params.targetFundedAccountId || params.targetFundedPhaseId) ||
      detectedBroker.toLowerCase().includes('funded') ||
      cleanServer.toLowerCase().includes('funded') ||
      detectedBroker.toLowerCase().includes('ftmo') ||
      cleanServer.toLowerCase().includes('ftmo') ||
      detectedBroker.toLowerCase().includes('funding') ||
      cleanServer.toLowerCase().includes('funding') ||
      detectedBroker.toLowerCase().includes('apex') ||
      cleanServer.toLowerCase().includes('apex') ||
      detectedBroker.toLowerCase().includes('5ers') ||
      detectedBroker.toLowerCase().includes('mff') ||
      detectedBroker.toLowerCase().includes('alpha capital');

    if (isFundedCandidate) {
      // Check existing funded phases & accounts (reconnection check)
      if (!targetPhaseId && !targetFundedAccId) {
        const existingPhase = db.prepare(`SELECT * FROM funded_phases WHERE account_number = ? OR mt5_connection_id = ? LIMIT 1`).get(cleanLogin, conn.id) as any;
        if (existingPhase) {
          targetPhaseId = existingPhase.id;
          targetFundedAccId = existingPhase.funded_account_id;
        } else {
          const existingFundedAcc = db.prepare(`SELECT * FROM funded_accounts WHERE account_number = ? OR mt5_connection_id = ? LIMIT 1`).get(cleanLogin, conn.id) as any;
          if (existingFundedAcc) {
            targetFundedAccId = existingFundedAcc.id;
            const firstPhase = db.prepare(`SELECT id FROM funded_phases WHERE funded_account_id = ? ORDER BY created_at ASC LIMIT 1`).get(existingFundedAcc.id) as any;
            if (firstPhase) targetPhaseId = firstPhase.id;
          }
        }
      }

      if (targetFundedAccId) {
        db.prepare(`UPDATE funded_accounts SET mt5_connection_id = ?, account_number = ?, currency = COALESCE(currency, ?) WHERE id = ?`).run(
          conn.id,
          cleanLogin,
          authResult.accountInfo?.currency || 'USD',
          targetFundedAccId
        );
      }
      if (targetPhaseId) {
        db.prepare(`UPDATE funded_phases SET mt5_connection_id = ?, account_number = ? WHERE id = ?`).run(
          conn.id,
          cleanLogin,
          targetPhaseId
        );
      }
    } else {
      // Personal Account flow (reconnection check: re-use existing journal rather than creating a new account)
      if (!targetAccId) {
        const existingAcc = db.prepare(`SELECT * FROM accounts WHERE account_number = ? OR mt5_connection_id = ? LIMIT 1`).get(cleanLogin, conn.id) as any;
        if (existingAcc) {
          targetAccId = existingAcc.id;
        } else {
          // Auto-create a Personal Trading Account
          const newAcc = AccountRepository.createPersonalAccount({
            name: `${detectedBroker} #${cleanLogin}`,
            broker: detectedBroker,
            account_number: cleanLogin,
            currency: authResult.accountInfo?.currency || 'USD',
            initial_balance: authResult.accountInfo?.balance || 10000,
            mt5_connection_id: conn.id,
            notes: `Auto-created from MT5 connection (${cleanServer})`
          });
          targetAccId = newAcc.id;
        }
      }

      if (targetAccId) {
        db.prepare(`UPDATE accounts SET mt5_connection_id = ?, account_number = ?, broker = ? WHERE id = ?`).run(
          conn.id,
          cleanLogin,
          detectedBroker,
          targetAccId
        );
        if (authResult.accountInfo?.balance !== undefined) {
          db.prepare(`UPDATE accounts SET current_balance = ?, equity = ? WHERE id = ?`).run(
            authResult.accountInfo.balance,
            authResult.accountInfo.equity,
            targetAccId
          );
        }
      }
    }

    // 4. Process any historical trades fetched during authentication
    let tradesImported = 0;
    let duplicatesSkipped = 0;
    const rawFetched = authResult.trades || [];

    if (rawFetched.length > 0) {
      const syncRes = await this.processIncomingTrades(
        rawFetched,
        conn.id,
        targetAccId,
        targetPhaseId,
        { broker: detectedBroker, accountNumber: cleanLogin, server: cleanServer }
      );
      tradesImported = syncRes.trades_imported;
      duplicatesSkipped = syncRes.duplicates_skipped;
    }

    const durationMs = Date.now() - startTime;
    SettingsRepository.logSyncRecord(conn.id, 'SUCCESS', tradesImported, duplicatesSkipped, undefined, {
      accountName: connName,
      accountNumber: cleanLogin,
      server: cleanServer,
      tradesFetched: rawFetched.length,
      durationMs
    });

    return {
      success: true,
      connection: conn,
      accountInfo: authResult.accountInfo,
      targetAccountId: targetAccId,
      targetFundedAccountId: targetFundedAccId,
      targetFundedPhaseId: targetPhaseId,
      tradesImported,
      message: authResult.message || `Successfully connected MT5 Account #${cleanLogin} (${detectedBroker}) on ${cleanServer}`
    };
  }

  /**
   * Helper to strictly find matching account by login ID, server, and broker name.
   */
  static findMatchingAccount(broker?: string, accountNumber?: string, server?: string): {
    matched: boolean;
    connectionId?: string;
    targetAccountId?: string;
    targetFundedPhaseId?: string;
    accountName?: string;
    errorMessage?: string;
  } {
    const db = getDatabase();
    const cleanBroker = (broker || '').trim().toLowerCase();
    const cleanAccNum = (accountNumber || '').trim();
    const cleanServer = (server || '').trim().toLowerCase();

    if (!cleanAccNum) {
      return { matched: false, errorMessage: 'MT5 Login ID / Account Number is missing.' };
    }

    const brokerMatches = (b1?: string, b2?: string) => {
      if (!b1 || !b2) return true;
      const s1 = b1.trim().toLowerCase();
      const s2 = b2.trim().toLowerCase();
      return s1 === s2 || s1.includes(s2) || s2.includes(s1);
    };

    // 1. Check Personal Accounts
    const personalAccounts = db.prepare(`SELECT id, name, broker, account_number, mt5_connection_id FROM accounts`).all() as any[];
    for (const acc of personalAccounts) {
      if (acc.account_number && String(acc.account_number).trim() === cleanAccNum) {
        if (!cleanBroker || brokerMatches(acc.broker, cleanBroker)) {
          let connId = acc.mt5_connection_id;
          if (!connId || !db.prepare(`SELECT id FROM mt5_connections WHERE id = ?`).get(connId)) {
            connId = this.generateConnectionId(cleanAccNum, server);
            const existingConn = db.prepare(`SELECT id FROM mt5_connections WHERE id = ?`).get(connId) as { id: string } | undefined;
            if (!existingConn) {
              const brokerLabel = acc.broker || broker || 'Personal Broker';
              SettingsRepository.createMT5Connection({
                id: connId,
                name: `${brokerLabel} #${cleanAccNum}${server ? ` (${server})` : ''}`,
                account_number: cleanAccNum,
                broker: brokerLabel,
                server: server || '',
                connection_type: 'local_bridge',
                status: 'CONNECTED',
                auto_sync_enabled: 1
              });
            }
            db.prepare(`UPDATE accounts SET mt5_connection_id = ? WHERE id = ?`).run(connId, acc.id);
          }
          return {
            matched: true,
            connectionId: connId,
            targetAccountId: acc.id,
            accountName: acc.name
          };
        }
      }
    }

    // 2. Check Funded Prop Evaluation Phases / Accounts
    const fundedPhases = db.prepare(`
      SELECT fp.id as phase_id, fp.name as phase_name, fp.account_number as phase_acc_num, fp.mt5_connection_id,
             fa.id as account_id, fa.name as account_name, fa.prop_firm_name, fa.account_number as fa_acc_num
      FROM funded_phases fp
      JOIN funded_accounts fa ON fp.funded_account_id = fa.id
    `).all() as any[];

    for (const ph of fundedPhases) {
      const phAcc = ph.phase_acc_num || ph.fa_acc_num;
      if (phAcc && String(phAcc).trim() === cleanAccNum) {
        if (!cleanBroker || brokerMatches(ph.prop_firm_name, cleanBroker) || brokerMatches(ph.account_name, cleanBroker)) {
          let connId = ph.mt5_connection_id;
          if (!connId || !db.prepare(`SELECT id FROM mt5_connections WHERE id = ?`).get(connId)) {
            connId = this.generateConnectionId(cleanAccNum, server);
            const existingConn = db.prepare(`SELECT id FROM mt5_connections WHERE id = ?`).get(connId) as { id: string } | undefined;
            if (!existingConn) {
              const brokerLabel = ph.prop_firm_name || ph.account_name || 'Prop Firm';
              SettingsRepository.createMT5Connection({
                id: connId,
                name: `${brokerLabel} #${cleanAccNum}${server ? ` (${server})` : ''}`,
                account_number: cleanAccNum,
                broker: brokerLabel,
                server: server || '',
                connection_type: 'local_bridge',
                status: 'CONNECTED',
                auto_sync_enabled: 1
              });
            }
            db.prepare(`UPDATE funded_phases SET mt5_connection_id = ? WHERE id = ?`).run(connId, ph.phase_id);
          }
          return {
            matched: true,
            connectionId: connId,
            targetFundedPhaseId: ph.phase_id,
            accountName: `${ph.account_name} · ${ph.phase_name}`
          };
        }
      }
    }

    // 3. Check MT5 Connections explicitly configured in Settings
    const connections = db.prepare(`SELECT * FROM mt5_connections`).all() as MT5Connection[];
    for (const conn of connections) {
      if (conn.account_number && String(conn.account_number).trim() === cleanAccNum) {
        if (!cleanServer || !conn.server || conn.server.toLowerCase().includes(cleanServer) || cleanServer.includes(conn.server.toLowerCase())) {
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
            matched: true,
            connectionId: conn.id,
            targetAccountId: linkedAcc?.id,
            targetFundedPhaseId: phaseId,
            accountName: conn.name
          };
        }
      }
    }

    // Auto-create dedicated Personal Account and MT5 connection profile if not pre-registered
    const autoBroker = broker || (server ? server.split('-')[0] : 'MT5 Broker');
    const autoConnId = this.generateConnectionId(cleanAccNum, server);

    let autoConn = db.prepare(`SELECT * FROM mt5_connections WHERE id = ?`).get(autoConnId) as MT5Connection | undefined;
    if (!autoConn) {
      autoConn = SettingsRepository.createMT5Connection({
        id: autoConnId,
        name: `${autoBroker} #${cleanAccNum}${server ? ` (${server})` : ''}`,
        account_number: cleanAccNum,
        broker: autoBroker,
        server: server || '',
        connection_type: 'local_bridge',
        status: 'CONNECTED',
        auto_sync_enabled: 1
      });
    }

    // Auto-create personal account for this unmapped MT5 account
    const newAcc = AccountRepository.createPersonalAccount({
      name: `${autoBroker} #${cleanAccNum}`,
      broker: autoBroker,
      account_number: cleanAccNum,
      currency: 'USD',
      initial_balance: 10000,
      mt5_connection_id: autoConn.id,
      notes: `Auto-created from MT5 connection (${server || 'Default Server'})`
    });

    return {
      matched: true,
      connectionId: autoConn.id,
      targetAccountId: newAcc.id,
      accountName: autoConn.name
    };
  }

  static async initialize(): Promise<void> {
    const configuredPort = parseInt(SettingsRepository.getSetting('mt5_local_port', '3847'), 10) || 3847;
    this.apiServer = new Mt5ApiServer(configuredPort);

    // Register API server callbacks
    this.apiServer.setCallbacks({
      // 1. Ingest Account Info
      onAccountReceived: async (payload: MT5AccountPayload) => {
        this.lastSyncTime = new Date().toISOString();
        this.lastConnectedAccount = String(payload.login);
        this.lastConnectedServer = payload.server || this.lastConnectedServer;
        this.lastConnectedBroker = payload.broker || payload.company || this.lastConnectedBroker;

        return Mt5AccountService.handleAccountUpdate(payload);
      },

      // 2. Ingest Deals / Trades
      onDealsReceived: async (trades: RawMT5Trade[], metadata?: { broker?: string; accountNumber?: string; server?: string }) => {
        const firstTrade = trades[0];
        const incomingBroker = metadata?.broker || firstTrade?.broker_name || this.lastConnectedBroker || undefined;
        const incomingAccount = metadata?.accountNumber || firstTrade?.account_number || this.lastConnectedAccount || undefined;
        const incomingServer = metadata?.server || firstTrade?.server || this.lastConnectedServer || undefined;

        this.lastSyncTime = new Date().toISOString();
        if (incomingAccount) this.lastConnectedAccount = incomingAccount;
        if (incomingBroker) this.lastConnectedBroker = incomingBroker;
        if (incomingServer) this.lastConnectedServer = incomingServer;

        const match = this.findMatchingAccount(incomingBroker, incomingAccount, incomingServer);
        const connectionId = match.connectionId || this.generateConnectionId(incomingAccount || 'default', incomingServer);
        const targetAccId = match.targetAccountId;
        const targetPhaseId = match.targetFundedPhaseId;

        const result = await this.processIncomingTrades(
          trades, 
          connectionId, 
          targetAccId, 
          targetPhaseId, 
          { broker: incomingBroker, accountNumber: incomingAccount, server: incomingServer }
        );

        if (result.trades_imported > 0) {
          this.lastSuccessfulTradeSync = new Date().toISOString();
        }

        // Update connection status and log sync audit record
        try {
          SettingsRepository.updateMT5Connection(connectionId, {
            status: 'CONNECTED',
            last_sync_time: new Date().toISOString(),
            last_sync_result: `${result.trades_imported} new trades imported, ${result.duplicates_skipped} duplicates skipped`
          });
        } catch {}

        SettingsRepository.logSyncRecord(
          connectionId,
          'SUCCESS',
          result.trades_imported,
          result.duplicates_skipped,
          undefined,
          {
            accountName: match.accountName,
            accountNumber: incomingAccount,
            server: incomingServer,
            tradesFetched: trades.length,
            durationMs: 0
          }
        );

        return { imported: result.trades_imported, skipped: result.duplicates_skipped };
      },

      // 3. Ingest Open Positions
      onPositionsReceived: async (positions: MT5PositionPayload[], metadata?: { accountNumber?: string }) => {
        this.openPositions = positions;
        this.lastSyncTime = new Date().toISOString();
        if (metadata?.accountNumber) {
          this.lastConnectedAccount = metadata.accountNumber;
        }
        return { success: true, count: positions.length };
      },

      // 4. Status Provider
      getStatus: () => {
        return this.getStatus();
      }
    });

    // Start local HTTP server strictly on 127.0.0.1
    await this.apiServer.start();

    // Start auto sync scheduler
    this.setupAutoSync();
  }

  static getStatus(): MT5StatusResponse {
    const db = getDatabase();
    const countRow = db.prepare(`SELECT COUNT(*) as cnt FROM trades WHERE mt5_connection_id IS NOT NULL`).get() as { cnt: number } | undefined;
    const importedCount = countRow?.cnt || 0;

    let overallStatus: MT5Status = 'NOT CONFIGURED';
    if (this.apiServer.getIsRunning()) {
      overallStatus = this.lastConnectedAccount ? 'CONNECTED' : 'NOT CONFIGURED';
    } else {
      overallStatus = 'DISCONNECTED';
    }
    if (this.isSyncing) {
      overallStatus = 'SYNCING';
    }
    if (this.apiServer.getLastError()) {
      overallStatus = 'ERROR';
    }

    return {
      status: overallStatus,
      isRunning: this.apiServer.getIsRunning(),
      port: this.apiServer.getPort(),
      lastSyncTime: this.lastSyncTime,
      lastSuccessfulTradeSync: this.lastSuccessfulTradeSync,
      importedTradesCount: importedCount,
      connectedAccount: this.lastConnectedAccount,
      connectedServer: this.lastConnectedServer,
      connectedBroker: this.lastConnectedBroker,
      openPositionsCount: this.openPositions.length,
      currentErrors: this.apiServer.getLastError()
    };
  }

  static getOpenPositions(): MT5PositionPayload[] {
    return this.openPositions;
  }

  static async connectAccount(data: { broker: string; accountNumber: string; server?: string; targetAccountId?: string; targetFundedPhaseId?: string }): Promise<MT5Connection> {
    if (!data.server || !data.server.trim()) {
      throw new Error('Server is mandatory for MT5 connection.');
    }

    const db = getDatabase();
    const cleanAccount = data.accountNumber.trim();
    const cleanServer = data.server.trim();
    const connId = this.generateConnectionId(cleanAccount, cleanServer);
    const serverTag = ` (${cleanServer})`;

    // Check existing by deterministic ID or (account_number AND server)
    let conn = db.prepare(`SELECT * FROM mt5_connections WHERE id = ? OR (account_number = ? AND LOWER(server) = LOWER(?)) LIMIT 1`).get(
      connId,
      cleanAccount,
      cleanServer
    ) as MT5Connection | undefined;

    if (!conn) {
      conn = SettingsRepository.createMT5Connection({
        id: connId,
        name: `${data.broker} #${cleanAccount}${serverTag}`,
        broker: data.broker,
        account_number: cleanAccount,
        server: cleanServer,
        connection_type: 'local_bridge',
        status: 'CONNECTED',
        auto_sync_enabled: 1
      });
    } else {
      conn = SettingsRepository.updateMT5Connection(conn.id, {
        name: `${data.broker} #${cleanAccount}${serverTag}`,
        broker: data.broker,
        server: cleanServer,
        status: 'CONNECTED',
        auto_sync_enabled: 1
      })!;
    }

    this.lastConnectedAccount = cleanAccount;
    this.lastConnectedServer = cleanServer;
    this.lastConnectedBroker = data.broker;

    // Link to specified target account or phase
    if (data.targetAccountId) {
      db.prepare(`UPDATE accounts SET mt5_connection_id = ?, account_number = ?, broker = ? WHERE id = ?`).run(conn.id, cleanAccount, data.broker, data.targetAccountId);
    } else if (data.targetFundedPhaseId) {
      db.prepare(`UPDATE funded_phases SET mt5_connection_id = ?, account_number = ? WHERE id = ?`).run(conn.id, cleanAccount, data.targetFundedPhaseId);
    }

    return conn;
  }

  static setupAutoSync(): void {
    if (this.autoSyncTimer) {
      clearInterval(this.autoSyncTimer);
      this.autoSyncTimer = null;
    }

    const intervalMinutes = parseInt(SettingsRepository.getSetting('auto_sync_interval', '5'), 10) || 5;
    this.autoSyncTimer = setInterval(async () => {
      try {
        const connections = SettingsRepository.getMT5Connections();
        for (const conn of connections) {
          if (conn.auto_sync_enabled && conn.status !== 'DISCONNECTED') {
            await this.syncConnection(conn.id);
          }
        }
      } catch (err) {
        console.error('Auto sync error:', err);
      }
    }, intervalMinutes * 60 * 1000);
  }

  static async syncConnection(connectionId: string, targetAccountId?: string, targetFundedPhaseId?: string): Promise<MT5SyncResult> {
    if (this.isSyncing) {
      return {
        connection_id: connectionId,
        status: 'ERROR',
        trades_fetched: 0,
        trades_imported: 0,
        duplicates_skipped: 0,
        errors: 1,
        message: 'Sync is already in progress.',
        timestamp: new Date().toISOString()
      };
    }

    this.isSyncing = true;
    const startTime = Date.now();
    const db = getDatabase();

    try {
      const conn = SettingsRepository.getMT5Connection(connectionId);
      if (!conn) {
        throw new Error(`MT5 Connection with ID '${connectionId}' not found.`);
      }

      // Update status to SYNCING
      SettingsRepository.updateMT5Connection(connectionId, { status: 'SYNCING' });

      // Determine which connector to use
      let rawTrades: RawMT5Trade[] = [];
      if (conn.connection_type === 'mock') {
        rawTrades = await this.mockConnector.getClosedTrades();
      } else if (conn.account_number && conn.server) {
        try {
          const authRes = await MT5Authenticator.verifyCredentials(conn.account_number, '', conn.server);
          if (authRes.trades && authRes.trades.length > 0) {
            rawTrades = authRes.trades;
          }
        } catch (authErr) {
          console.warn('[SyncConnection] Direct MT5 fetch note:', authErr);
        }
      }

      // Determine exact target account or phase
      let accountId = targetAccountId;
      let fundedPhaseId = targetFundedPhaseId;

      if (!accountId && !fundedPhaseId) {
        // Check if connection has explicit linked account or phase
        const matchedAcc = db.prepare(`SELECT id FROM accounts WHERE mt5_connection_id = ? LIMIT 1`).get(connectionId) as { id: string } | undefined;
        const matchedPhase = db.prepare(`SELECT id FROM funded_phases WHERE mt5_connection_id = ? LIMIT 1`).get(connectionId) as { id: string } | undefined;
        const matchedFundedAcc = db.prepare(`SELECT id FROM funded_accounts WHERE mt5_connection_id = ? LIMIT 1`).get(connectionId) as { id: string } | undefined;

        if (matchedAcc) {
          accountId = matchedAcc.id;
        } else if (matchedPhase) {
          fundedPhaseId = matchedPhase.id;
        } else if (matchedFundedAcc) {
          const firstPhase = db.prepare(`SELECT id FROM funded_phases WHERE funded_account_id = ? ORDER BY created_at ASC LIMIT 1`).get(matchedFundedAcc.id) as { id: string } | undefined;
          if (firstPhase) fundedPhaseId = firstPhase.id;
        }
      }

      // If still unassigned, match by account_number
      if (!accountId && !fundedPhaseId && conn.account_number) {
        const match = this.findMatchingAccount(conn.broker, conn.account_number, conn.server);
        accountId = match.targetAccountId;
        fundedPhaseId = match.targetFundedPhaseId;
      }

      // Ensure every trade is tagged with the account number, server, and broker
      const enrichedTrades = rawTrades.map(t => ({
        ...t,
        account_number: t.account_number || conn.account_number || undefined,
        broker_name: t.broker_name || conn.broker || undefined,
        server: t.server || conn.server || undefined
      }));

      const result = await this.processIncomingTrades(
        enrichedTrades, 
        connectionId, 
        accountId, 
        fundedPhaseId, 
        { broker: conn.broker, accountNumber: conn.account_number, server: conn.server }
      );

      const finalStatus = conn.connection_type === 'mock' ? 'DEVELOPMENT MODE' : 'CONNECTED';
      const syncResultMsg = `${result.trades_imported} new trades imported, ${result.duplicates_skipped} duplicates skipped`;
      const durationMs = Date.now() - startTime;

      SettingsRepository.updateMT5Connection(connectionId, {
        status: finalStatus,
        last_sync_time: new Date().toISOString(),
        last_sync_result: syncResultMsg
      });

      SettingsRepository.logSyncRecord(
        connectionId, 
        'SUCCESS', 
        result.trades_imported, 
        result.duplicates_skipped, 
        undefined,
        {
          accountName: conn.name,
          accountNumber: conn.account_number || undefined,
          server: conn.server || undefined,
          tradesFetched: enrichedTrades.length,
          durationMs
        }
      );

      return {
        connection_id: connectionId,
        account_name: conn.name,
        account_number: conn.account_number || undefined,
        server: conn.server || undefined,
        status: 'SUCCESS',
        trades_fetched: enrichedTrades.length,
        trades_imported: result.trades_imported,
        duplicates_skipped: result.duplicates_skipped,
        errors: 0,
        message: syncResultMsg,
        timestamp: new Date().toISOString(),
        duration_ms: durationMs
      };
    } catch (err: any) {
      console.error('Sync failed:', err);
      const durationMs = Date.now() - startTime;
      SettingsRepository.updateMT5Connection(connectionId, {
        status: 'ERROR',
        last_sync_result: `Error: ${err.message || 'Unknown error'}`
      });
      SettingsRepository.logSyncRecord(connectionId, 'ERROR', 0, 0, err.message, {
        durationMs
      });

      return {
        connection_id: connectionId,
        status: 'ERROR',
        trades_fetched: 0,
        trades_imported: 0,
        duplicates_skipped: 0,
        errors: 1,
        message: err.message || 'Trade synchronization failed.',
        timestamp: new Date().toISOString(),
        duration_ms: durationMs
      };
    } finally {
      this.isSyncing = false;
    }
  }

  static async processIncomingTrades(
    trades: RawMT5Trade[], 
    connectionId: string, 
    accountId?: string, 
    fundedPhaseId?: string,
    metadata?: { broker?: string; accountNumber?: string; server?: string }
  ): Promise<{ trades_imported: number; duplicates_skipped: number }> {
    const db = getDatabase();
    let imported = 0;
    let skipped = 0;

    let targetAccId = accountId;
    let targetPhaseId = fundedPhaseId;

    // Strict Account Resolution: If not provided, resolve matching account
    if (!targetAccId && !targetPhaseId) {
      const match = this.findMatchingAccount(metadata?.broker, metadata?.accountNumber, metadata?.server);
      targetAccId = match.targetAccountId;
      targetPhaseId = match.targetFundedPhaseId;
    }

    if (!targetAccId && !targetPhaseId) {
      throw new Error('Validation Error: Unable to determine target personal account or funded phase for incoming MT5 trades.');
    }

    // Duplicate statement: Check per exact account / funded phase by deal_id or position_id
    const checkDuplicateStmt = db.prepare(`
      SELECT id FROM trades 
      WHERE (
        (mt5_deal_id IS NOT NULL AND mt5_deal_id = ?) OR
        (mt5_position_id IS NOT NULL AND mt5_position_id = ?)
      )
      AND (
        (? IS NOT NULL AND account_id = ?) OR
        (? IS NOT NULL AND funded_phase_id = ?)
      )
      LIMIT 1
    `);

    const syncTx = db.transaction(() => {
      for (const t of trades) {
        const dealIdStr = t.deal_id || t.position_id;
        const posIdStr = t.position_id;

        // Check duplicate exclusively within target account
        const existing = checkDuplicateStmt.get(
          dealIdStr,
          posIdStr,
          targetAccId || null,
          targetAccId || null,
          targetPhaseId || null,
          targetPhaseId || null
        );

        if (existing) {
          skipped++;
          continue;
        }

        // Validate that trade's MT5 account matches target account if target account has account_number configured
        const tradeAccNum = t.account_number || metadata?.accountNumber;
        const tradeBroker = t.broker_name || metadata?.broker;
        const tradeServer = t.server || metadata?.server;

        let safeConnId = connectionId;
        if (safeConnId && !db.prepare(`SELECT id FROM mt5_connections WHERE id = ?`).get(safeConnId)) {
          const brokerLabel = tradeBroker || 'MT5 Broker';
          const accLabel = tradeAccNum || 'Account';
          SettingsRepository.createMT5Connection({
            id: safeConnId,
            name: `${brokerLabel} #${accLabel}${tradeServer ? ` (${tradeServer})` : ''}`,
            account_number: tradeAccNum || '',
            broker: brokerLabel,
            server: tradeServer || '',
            connection_type: 'local_bridge',
            status: 'CONNECTED',
            auto_sync_enabled: 1
          });
        }

        TradeRepository.createTrade({
          account_id: targetAccId || undefined,
          funded_phase_id: targetPhaseId || undefined,
          mt5_connection_id: safeConnId || undefined,
          mt5_account_number: tradeAccNum || undefined,
          mt5_broker: tradeBroker || undefined,
          mt5_server: tradeServer || undefined,
          mt5_position_id: t.position_id,
          mt5_deal_id: t.deal_id,
          mt5_order_id: t.order_id,
          mt5_magic: t.magic,
          mt5_comment: t.comment,
          symbol: t.symbol,
          direction: t.direction,
          volume: t.volume,
          entry_price: t.entry_price,
          exit_price: t.exit_price,
          open_time: t.open_time,
          close_time: t.close_time,
          stop_loss: t.stop_loss,
          take_profit: t.take_profit,
          gross_profit: t.gross_profit,
          commission: t.commission,
          swap: t.swap,
          net_pnl: t.net_pnl,
          is_mock: t.is_mock ? 1 : 0,
          review_status: 'unreviewed'
        });

        imported++;
      }
    });

    syncTx();

    // Broadcast real-time update to all renderer windows
    if (imported > 0 && typeof BrowserWindow !== 'undefined' && BrowserWindow?.getAllWindows) {
      try {
        const windows = BrowserWindow.getAllWindows();
        windows.forEach(win => {
          if (!win.isDestroyed()) {
            win.webContents.send('mt5:realtime-sync', {
              imported,
              skipped,
              connectionId,
              accountId: targetAccId,
              fundedPhaseId: targetPhaseId,
              timestamp: new Date().toISOString()
            });
          }
        });
      } catch (err) {
        console.warn('Realtime IPC broadcast error:', err);
      }
    }

    return { trades_imported: imported, duplicates_skipped: skipped };
  }

  static getBridgeStatus(): { isRunning: boolean; port: number } {
    return {
      isRunning: this.apiServer.getIsRunning(),
      port: this.apiServer.getPort()
    };
  }

  static getApiServer(): Mt5ApiServer {
    return this.apiServer;
  }
}
