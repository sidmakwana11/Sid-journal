import { IMT5Connector } from './connector-interface';
import { MT5AccountInfo, RawMT5Trade, MT5Status } from './types';

export class MockMT5Connector implements IMT5Connector {
  private isConnected: boolean = true;

  async connect(): Promise<boolean> {
    this.isConnected = true;
    return true;
  }

  async disconnect(): Promise<boolean> {
    this.isConnected = false;
    return true;
  }

  async getStatus(): Promise<MT5Status> {
    return 'DEVELOPMENT MODE';
  }

  async getAccountInfo(): Promise<MT5AccountInfo> {
    return {
      account_number: 'MOCK-889214',
      broker: 'Development Simulated Broker',
      server: 'DevDemo-Server',
      currency: 'USD',
      balance: 103420.50,
      equity: 103420.50,
      profit: 3420.50,
      margin: 0,
      margin_free: 103420.50,
      leverage: 100
    };
  }

  async getClosedTrades(): Promise<RawMT5Trade[]> {
    // Generate realistic trading dataset spanning recent weeks
    const now = Date.now();
    const oneDay = 24 * 60 * 60 * 1000;
    const oneHour = 60 * 60 * 1000;

    const sampleTrades: RawMT5Trade[] = [
      {
        position_id: 'MT5_POS_1001',
        deal_id: 'DEAL_2001',
        order_id: 'ORD_3001',
        magic: 12345,
        comment: '[DEV DATA] London liquidity sweep scalp',
        symbol: 'XAUUSD',
        direction: 'BUY',
        volume: 0.50,
        entry_price: 2342.20,
        exit_price: 2349.05,
        open_time: new Date(now - 14 * oneDay - 4 * oneHour).toISOString(),
        close_time: new Date(now - 14 * oneDay - 2 * oneHour).toISOString(),
        stop_loss: 2335.00,
        take_profit: 2350.00,
        gross_profit: 342.50,
        commission: -3.50,
        swap: 0,
        net_pnl: 339.00,
        is_mock: true
      },
      {
        position_id: 'MT5_POS_1002',
        deal_id: 'DEAL_2002',
        order_id: 'ORD_3002',
        magic: 12345,
        comment: '[DEV DATA] EURUSD London NY overlap',
        symbol: 'EURUSD',
        direction: 'SELL',
        volume: 1.00,
        entry_price: 1.08850,
        exit_price: 1.08420,
        open_time: new Date(now - 13 * oneDay - 5 * oneHour).toISOString(),
        close_time: new Date(now - 13 * oneDay - 1 * oneHour).toISOString(),
        stop_loss: 1.09050,
        take_profit: 1.08350,
        gross_profit: 430.00,
        commission: -7.00,
        swap: -1.50,
        net_pnl: 421.50,
        is_mock: true
      },
      {
        position_id: 'MT5_POS_1003',
        deal_id: 'DEAL_2003',
        order_id: 'ORD_3003',
        magic: 0,
        comment: '[DEV DATA] GBPUSD early entry loss',
        symbol: 'GBPUSD',
        direction: 'BUY',
        volume: 0.75,
        entry_price: 1.29400,
        exit_price: 1.29150,
        open_time: new Date(now - 11 * oneDay - 6 * oneHour).toISOString(),
        close_time: new Date(now - 11 * oneDay - 5 * oneHour).toISOString(),
        stop_loss: 1.29150,
        take_profit: 1.30000,
        gross_profit: -187.50,
        commission: -5.25,
        swap: 0,
        net_pnl: -192.75,
        is_mock: true
      },
      {
        position_id: 'MT5_POS_1004',
        deal_id: 'DEAL_2004',
        order_id: 'ORD_3004',
        magic: 55443,
        comment: '[DEV DATA] NAS100 NY session breakout',
        symbol: 'NAS100',
        direction: 'BUY',
        volume: 2.00,
        entry_price: 18250.00,
        exit_price: 18410.00,
        open_time: new Date(now - 10 * oneDay - 3 * oneHour).toISOString(),
        close_time: new Date(now - 10 * oneDay - 1 * oneHour).toISOString(),
        stop_loss: 18200.00,
        take_profit: 18450.00,
        gross_profit: 640.00,
        commission: -4.00,
        swap: 0,
        net_pnl: 636.00,
        is_mock: true
      },
      {
        position_id: 'MT5_POS_1005',
        deal_id: 'DEAL_2005',
        order_id: 'ORD_3005',
        magic: 12345,
        comment: '[DEV DATA] Gold reversal stopped out',
        symbol: 'XAUUSD',
        direction: 'SELL',
        volume: 0.50,
        entry_price: 2360.50,
        exit_price: 2366.50,
        open_time: new Date(now - 8 * oneDay - 7 * oneHour).toISOString(),
        close_time: new Date(now - 8 * oneDay - 6 * oneHour).toISOString(),
        stop_loss: 2366.50,
        take_profit: 2345.00,
        gross_profit: -300.00,
        commission: -3.50,
        swap: 0,
        net_pnl: -303.50,
        is_mock: true
      },
      {
        position_id: 'MT5_POS_1006',
        deal_id: 'DEAL_2006',
        order_id: 'ORD_3006',
        magic: 12345,
        comment: '[DEV DATA] Gold Asian range re-test',
        symbol: 'XAUUSD',
        direction: 'BUY',
        volume: 0.80,
        entry_price: 2355.10,
        exit_price: 2372.40,
        open_time: new Date(now - 6 * oneDay - 4 * oneHour).toISOString(),
        close_time: new Date(now - 6 * oneDay - 1 * oneHour).toISOString(),
        stop_loss: 2348.00,
        take_profit: 2375.00,
        gross_profit: 1384.00,
        commission: -5.60,
        swap: -2.10,
        net_pnl: 1376.30,
        is_mock: true
      },
      {
        position_id: 'MT5_POS_1007',
        deal_id: 'DEAL_2007',
        order_id: 'ORD_3007',
        magic: 0,
        comment: '[DEV DATA] EURUSD fakeout loss',
        symbol: 'EURUSD',
        direction: 'BUY',
        volume: 1.00,
        entry_price: 1.09100,
        exit_price: 1.08880,
        open_time: new Date(now - 5 * oneDay - 6 * oneHour).toISOString(),
        close_time: new Date(now - 5 * oneDay - 4 * oneHour).toISOString(),
        stop_loss: 1.08880,
        take_profit: 1.09600,
        gross_profit: -220.00,
        commission: -7.00,
        swap: 0,
        net_pnl: -227.00,
        is_mock: true
      },
      {
        position_id: 'MT5_POS_1008',
        deal_id: 'DEAL_2008',
        order_id: 'ORD_3008',
        magic: 55443,
        comment: '[DEV DATA] NAS100 Afternoon momentum',
        symbol: 'NAS100',
        direction: 'BUY',
        volume: 1.50,
        entry_price: 18380.00,
        exit_price: 18510.00,
        open_time: new Date(now - 3 * oneDay - 5 * oneHour).toISOString(),
        close_time: new Date(now - 3 * oneDay - 2 * oneHour).toISOString(),
        stop_loss: 18320.00,
        take_profit: 18550.00,
        gross_profit: 390.00,
        commission: -3.00,
        swap: 0,
        net_pnl: 387.00,
        is_mock: true
      },
      {
        position_id: 'MT5_POS_1009',
        deal_id: 'DEAL_2009',
        order_id: 'ORD_3009',
        magic: 12345,
        comment: '[DEV DATA] GBPUSD pullback continuation',
        symbol: 'GBPUSD',
        direction: 'SELL',
        volume: 0.60,
        entry_price: 1.29800,
        exit_price: 1.29250,
        open_time: new Date(now - 2 * oneDay - 8 * oneHour).toISOString(),
        close_time: new Date(now - 2 * oneDay - 3 * oneHour).toISOString(),
        stop_loss: 1.30050,
        take_profit: 1.29200,
        gross_profit: 330.00,
        commission: -4.20,
        swap: -0.80,
        net_pnl: 325.00,
        is_mock: true
      },
      {
        position_id: 'MT5_POS_1010',
        deal_id: 'DEAL_2010',
        order_id: 'ORD_3010',
        magic: 12345,
        comment: '[DEV DATA] XAUUSD London morning sweep',
        symbol: 'XAUUSD',
        direction: 'BUY',
        volume: 0.60,
        entry_price: 2368.50,
        exit_price: 2379.00,
        open_time: new Date(now - 1 * oneDay - 4 * oneHour).toISOString(),
        close_time: new Date(now - 1 * oneDay - 1 * oneHour).toISOString(),
        stop_loss: 2362.00,
        take_profit: 2380.00,
        gross_profit: 630.00,
        commission: -4.20,
        swap: 0,
        net_pnl: 625.80,
        is_mock: true
      }
    ];

    return sampleTrades;
  }
}
