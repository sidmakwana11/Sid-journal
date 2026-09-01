import { MT5AccountInfo, RawMT5Trade, MT5Status } from './types';

export interface IMT5Connector {
  connect(config?: any): Promise<boolean>;
  disconnect(): Promise<boolean>;
  getAccountInfo(): Promise<MT5AccountInfo>;
  getClosedTrades(since?: string): Promise<RawMT5Trade[]>;
  getStatus(): Promise<MT5Status>;
}
