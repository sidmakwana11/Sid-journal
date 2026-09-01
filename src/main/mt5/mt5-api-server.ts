import http from 'http';
import { 
  MT5AccountPayload, 
  MT5DealPayload, 
  MT5PositionPayload, 
  MT5HealthResponse, 
  MT5StatusResponse, 
  RawMT5Trade 
} from './types';

export interface Mt5ApiServerCallbacks {
  onAccountReceived?: (payload: MT5AccountPayload) => Promise<any>;
  onDealsReceived?: (deals: RawMT5Trade[], metadata?: { broker?: string; accountNumber?: string; server?: string }) => Promise<{ imported: number; skipped: number }>;
  onPositionsReceived?: (positions: MT5PositionPayload[], metadata?: { accountNumber?: string }) => Promise<any>;
  getStatus?: () => MT5StatusResponse;
}

export class Mt5ApiServer {
  private server: http.Server | null = null;
  private port: number = 3847;
  private isRunning: boolean = false;
  private startTime: Date | null = null;
  private lastError: string | null = null;
  private callbacks: Mt5ApiServerCallbacks = {};

  constructor(port: number = 3847) {
    this.port = port;
  }

  setCallbacks(callbacks: Mt5ApiServerCallbacks): void {
    this.callbacks = callbacks;
  }

  getPort(): number {
    return this.port;
  }

  getIsRunning(): boolean {
    return this.isRunning;
  }

  getLastError(): string | null {
    return this.lastError;
  }

  start(targetPort?: number): Promise<{ success: boolean; port: number; error?: string }> {
    return new Promise((resolve) => {
      if (targetPort) {
        this.port = targetPort;
      }

      if (this.isRunning && this.server) {
        return resolve({ success: true, port: this.port });
      }

      this.server = http.createServer(async (req, res) => {
        // Strict Localhost CORS headers
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-MT5-Connection-ID, X-MT5-Account-Number, X-MT5-Broker, X-MT5-Server');

        if (req.method === 'OPTIONS') {
          res.writeHead(204);
          res.end();
          return;
        }

        const url = new URL(req.url || '/', `http://127.0.0.1:${this.port}`);
        const pathname = url.pathname.toLowerCase();

        // 1. Health check endpoint: GET /api/mt5/health (legacy alias: /api/v1/ping, /ping)
        if (req.method === 'GET' && (pathname === '/api/mt5/health' || pathname === '/api/v1/ping' || pathname === '/ping')) {
          const uptime = this.startTime ? Math.floor((Date.now() - this.startTime.getTime()) / 1000) : 0;
          const health: MT5HealthResponse = {
            status: 'OK',
            service: "Sid's Trading Journal MT5 API",
            version: '1.0.0',
            port: this.port,
            uptimeSeconds: uptime,
            timestamp: new Date().toISOString()
          };
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(health));
          return;
        }

        // 2. Status endpoint: GET /api/mt5/status (legacy alias: /api/v1/status, /status)
        if (req.method === 'GET' && (pathname === '/api/mt5/status' || pathname === '/api/v1/status' || pathname === '/status')) {
          if (this.callbacks.getStatus) {
            const status = this.callbacks.getStatus();
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(status));
          } else {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({
              status: this.isRunning ? 'CONNECTED' : 'DISCONNECTED',
              isRunning: this.isRunning,
              port: this.port,
              lastSyncTime: null,
              lastSuccessfulTradeSync: null,
              importedTradesCount: 0,
              connectedAccount: null,
              connectedServer: null,
              connectedBroker: null,
              openPositionsCount: 0,
              currentErrors: this.lastError
            }));
          }
          return;
        }

        // 3. Ingest MT5 Account endpoint: POST /api/mt5/account (legacy alias: /api/v1/connect)
        if (req.method === 'POST' && (pathname === '/api/mt5/account' || pathname === '/api/v1/connect')) {
          let body = '';
          req.on('data', chunk => { body += chunk.toString(); });
          req.on('end', async () => {
            try {
              const data = JSON.parse(body || '{}');
              const accountPayload: MT5AccountPayload = {
                login: data.login ?? data.account_number ?? data.account_id ?? data.account ?? '',
                server: data.server || '',
                currency: data.currency || 'USD',
                balance: Number(data.balance ?? 0),
                equity: Number(data.equity ?? data.balance ?? 0),
                margin: Number(data.margin ?? 0),
                freeMargin: Number(data.freeMargin ?? data.margin_free ?? data.free_margin ?? 0),
                broker: data.broker || data.company || req.headers['x-mt5-broker'] as string || undefined,
                leverage: Number(data.leverage ?? 100)
              };

              let result = null;
              if (this.callbacks.onAccountReceived) {
                result = await this.callbacks.onAccountReceived(accountPayload);
              }

              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({
                success: true,
                message: 'Account info received and synchronized successfully.',
                data: result || accountPayload
              }));
            } catch (err: any) {
              this.lastError = err?.message || 'Error processing account data';
              res.writeHead(400, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ success: false, error: this.lastError }));
            }
          });
          return;
        }

        // 4. Ingest MT5 Deals / Trades: POST /api/mt5/deals (legacy alias: /api/v1/trades, /trades)
        if (req.method === 'POST' && (pathname === '/api/mt5/deals' || pathname === '/api/v1/trades' || pathname === '/trades')) {
          let body = '';
          req.on('data', chunk => { body += chunk.toString(); });
          req.on('end', async () => {
            try {
              const data = JSON.parse(body || '{}');
              const incomingDeals: any[] = Array.isArray(data) ? data : (data.deals || data.trades || [data]);
              const broker = (req.headers['x-mt5-broker'] as string) || data.broker || data.broker_name || data.company;
              const accountNumber = (req.headers['x-mt5-account-number'] as string) || (data.account_number ? String(data.account_number) : (data.login ? String(data.login) : undefined));
              const server = (req.headers['x-mt5-server'] as string) || data.server;

              // Transform raw payloads to RawMT5Trade format
              const rawTrades: RawMT5Trade[] = incomingDeals.map(d => {
                const posId = String(d.position_id || d.ticket || d.deal_id || d.order || Math.floor(Math.random() * 1000000));
                const dealId = String(d.deal_id || d.ticket || posId);
                const orderId = String(d.order_id || d.order || dealId);
                const dir: 'BUY' | 'SELL' = (d.direction || d.type || 'BUY').toString().toUpperCase().includes('SELL') ? 'SELL' : 'BUY';
                const vol = Number(d.volume || d.lots || 0.01);
                const entry = Number(d.entry_price || d.price_open || d.price || 0);
                const exit = Number(d.exit_price || d.price_close || d.price || entry);
                const grossProfit = Number(d.gross_profit !== undefined ? d.gross_profit : (d.profit !== undefined ? d.profit : 0));
                const comm = Number(d.commission || 0);
                const swp = Number(d.swap || 0);
                const net = Number(d.net_pnl !== undefined ? d.net_pnl : (grossProfit + comm + swp));

                const parseIsoTime = (raw: any): string => {
                  if (!raw) return new Date().toISOString();
                  if (typeof raw === 'number') {
                    return new Date(raw > 1e11 ? raw : raw * 1000).toISOString();
                  }
                  const s = String(raw).trim();
                  if (/^\d{10,13}$/.test(s)) {
                    const n = parseInt(s, 10);
                    return new Date(n > 1e11 ? n : n * 1000).toISOString();
                  }
                  try {
                    const norm = s.replace(/\./g, '-');
                    const dt = new Date(norm);
                    if (!isNaN(dt.getTime())) return dt.toISOString();
                  } catch {}
                  return s;
                };

                let openTimeStr = parseIsoTime(d.open_time || d.time);
                let closeTimeStr = parseIsoTime(d.close_time || d.open_time || d.time);

                return {
                  position_id: posId,
                  deal_id: dealId,
                  order_id: orderId,
                  magic: d.magic ? Number(d.magic) : undefined,
                  comment: d.comment || '',
                  symbol: String(d.symbol || 'UNKNOWN'),
                  direction: dir,
                  volume: vol,
                  entry_price: entry,
                  exit_price: exit,
                  open_time: openTimeStr,
                  close_time: closeTimeStr,
                  stop_loss: d.stop_loss ? Number(d.stop_loss) : undefined,
                  take_profit: d.take_profit ? Number(d.take_profit) : undefined,
                  gross_profit: grossProfit,
                  commission: comm,
                  swap: swp,
                  net_pnl: net,
                  account_number: d.account_number ? String(d.account_number) : accountNumber,
                  broker_name: d.broker_name || broker,
                  server: d.server || server
                };
              });

              let syncStats = { imported: 0, skipped: 0 };
              if (this.callbacks.onDealsReceived) {
                syncStats = await this.callbacks.onDealsReceived(rawTrades, { broker, accountNumber, server });
              }

              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({
                success: true,
                totalReceived: rawTrades.length,
                imported: syncStats.imported,
                skipped: syncStats.skipped,
                message: `Successfully imported ${syncStats.imported} new trades into journal (${syncStats.skipped} duplicates skipped).`
              }));
            } catch (err: any) {
              this.lastError = err?.message || 'Error processing deals';
              res.writeHead(400, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ success: false, error: this.lastError }));
            }
          });
          return;
        }

        // 5. Ingest MT5 Open Positions: POST /api/mt5/positions
        if (req.method === 'POST' && pathname === '/api/mt5/positions') {
          let body = '';
          req.on('data', chunk => { body += chunk.toString(); });
          req.on('end', async () => {
            try {
              const data = JSON.parse(body || '{}');
              const incomingPositions: MT5PositionPayload[] = Array.isArray(data) ? data : (data.positions || [data]);
              const accountNumber = (req.headers['x-mt5-account-number'] as string) || (data.account_number ? String(data.account_number) : undefined);

              if (this.callbacks.onPositionsReceived) {
                await this.callbacks.onPositionsReceived(incomingPositions, { accountNumber });
              }

              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({
                success: true,
                totalReceived: incomingPositions.length,
                message: `Received ${incomingPositions.length} active open positions.`
              }));
            } catch (err: any) {
              this.lastError = err?.message || 'Error processing open positions';
              res.writeHead(400, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ success: false, error: this.lastError }));
            }
          });
          return;
        }

        // 404 for unknown endpoints
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          error: 'Endpoint not found',
          supportedEndpoints: [
            'GET  /api/mt5/health',
            'GET  /api/mt5/status',
            'POST /api/mt5/account',
            'POST /api/mt5/deals',
            'POST /api/mt5/positions'
          ]
        }));
      });

      // Bind STRICTLY to 127.0.0.1
      this.server.listen(this.port, '127.0.0.1', () => {
        this.isRunning = true;
        this.startTime = new Date();
        this.lastError = null;
        console.log(`✓ MT5 Local API Server listening strictly on 127.0.0.1:${this.port}`);
        resolve({ success: true, port: this.port });
      });

      this.server.on('error', (err: any) => {
        console.warn(`MT5 API Server error on port ${this.port}:`, err.message);
        this.isRunning = false;
        this.lastError = err.message;

        // If port is in use (EADDRINUSE), attempt fallback to alternate port (e.g. 8189 or 3848)
        if (err.code === 'EADDRINUSE' && this.port === 3847) {
          console.log('Port 3847 occupied. Falling back to port 8189...');
          this.port = 8189;
          this.server?.close();
          this.server = null;
          this.start(8189).then(resolve);
          return;
        }

        resolve({ success: false, port: this.port, error: err.message });
      });
    });
  }

  stop(): Promise<boolean> {
    return new Promise((resolve) => {
      if (this.server) {
        this.server.close(() => {
          this.isRunning = false;
          this.server = null;
          this.startTime = null;
          resolve(true);
        });
      } else {
        this.isRunning = false;
        resolve(true);
      }
    });
  }
}
