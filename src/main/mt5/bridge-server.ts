import { Mt5ApiServer } from './mt5-api-server';
import { RawMT5Trade } from './types';

/**
 * Backward compatibility wrapper around Mt5ApiServer
 */
export class LocalMT5BridgeServer {
  private apiServer: Mt5ApiServer;

  constructor(port: number = 3847) {
    this.apiServer = new Mt5ApiServer(port);
  }

  setCallback(cb: (trades: RawMT5Trade[], connectionId: string, metadata?: { broker?: string; accountNumber?: string }) => Promise<{ imported: number; skipped: number }>) {
    this.apiServer.setCallbacks({
      onDealsReceived: async (trades, metadata) => {
        return cb(trades, 'default_mt5', metadata);
      }
    });
  }

  setConnectCallback(cb: (data: { broker: string; accountNumber: string; server?: string; targetAccountId?: string; targetFundedPhaseId?: string }) => Promise<any>) {
    this.apiServer.setCallbacks({
      onAccountReceived: async (data) => {
        return cb({
          broker: data.broker || data.company || 'MT5 Broker',
          accountNumber: String(data.login),
          server: data.server
        });
      }
    });
  }

  async start(): Promise<boolean> {
    const res = await this.apiServer.start();
    return res.success;
  }

  async stop(): Promise<boolean> {
    return this.apiServer.stop();
  }

  getStatus(): { isRunning: boolean; port: number } {
    return {
      isRunning: this.apiServer.getIsRunning(),
      port: this.apiServer.getPort()
    };
  }
}
