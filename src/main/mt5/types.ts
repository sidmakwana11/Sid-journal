export interface MT5AccountInfo {
  account_number: string;
  broker: string;
  server: string;
  currency: string;
  balance: number;
  equity: number;
  profit: number;
  margin: number;
  margin_free: number;
  leverage: number;
}

export interface MT5AccountPayload {
  login: number | string;
  server: string;
  currency?: string;
  balance?: number;
  equity?: number;
  margin?: number;
  freeMargin?: number;
  margin_free?: number;
  broker?: string;
  company?: string;
  leverage?: number;
  profit?: number;
}

export interface RawMT5Trade {
  position_id: string;
  deal_id?: string;
  order_id?: string;
  magic?: number;
  comment?: string;
  symbol: string;
  direction: 'BUY' | 'SELL';
  volume: number;
  entry_price: number;
  exit_price: number;
  open_time: string; // ISO or YYYY-MM-DD HH:mm:ss
  close_time: string;
  stop_loss?: number;
  take_profit?: number;
  gross_profit: number;
  commission: number;
  swap: number;
  net_pnl: number;
  account_number?: string;
  broker_name?: string;
  server?: string;
  is_mock?: boolean;
}

export interface MT5DealPayload {
  deal_id?: number | string;
  ticket?: number | string;
  order_id?: number | string;
  order?: number | string;
  position_id?: number | string;
  symbol: string;
  direction?: 'BUY' | 'SELL' | string;
  type?: 'BUY' | 'SELL' | number | string;
  volume: number;
  entry_price?: number;
  exit_price?: number;
  price?: number;
  stop_loss?: number;
  take_profit?: number;
  open_time?: string;
  close_time?: string;
  time?: string | number;
  profit?: number;
  gross_profit?: number;
  commission?: number;
  swap?: number;
  net_pnl?: number;
  magic?: number;
  comment?: string;
  account_number?: number | string;
  login?: number | string;
  server?: string;
  broker?: string;
  broker_name?: string;
}

export interface MT5PositionPayload {
  position_id: number | string;
  ticket?: number | string;
  symbol: string;
  direction?: 'BUY' | 'SELL' | string;
  type?: 'BUY' | 'SELL' | number | string;
  volume: number;
  entry_price?: number;
  price_open?: number;
  current_price?: number;
  price_current?: number;
  stop_loss?: number;
  take_profit?: number;
  open_time?: string;
  time?: string | number;
  profit?: number;
  commission?: number;
  swap?: number;
  magic?: number;
  comment?: string;
  account_number?: number | string;
}

export interface MT5SyncResult {
  connection_id: string;
  account_name?: string;
  account_number?: string;
  server?: string;
  status: 'SUCCESS' | 'ERROR';
  trades_fetched: number;
  trades_imported: number;
  duplicates_skipped: number;
  errors: number;
  message: string;
  timestamp: string;
  duration_ms?: number;
}

export interface MT5SyncLog {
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
}

export interface MT5HealthResponse {
  status: 'OK' | 'ERROR';
  service: string;
  version: string;
  port: number;
  uptimeSeconds: number;
  timestamp: string;
}

export interface MT5StatusResponse {
  status: MT5Status;
  isRunning: boolean;
  port: number;
  lastSyncTime: string | null;
  lastSuccessfulTradeSync: string | null;
  importedTradesCount: number;
  connectedAccount: string | null;
  connectedServer: string | null;
  connectedBroker: string | null;
  openPositionsCount: number;
  currentErrors: string | null;
}

export type MT5Status = 'CONNECTED' | 'DISCONNECTED' | 'SYNCING' | 'ERROR' | 'NOT CONFIGURED' | 'DEVELOPMENT MODE';

