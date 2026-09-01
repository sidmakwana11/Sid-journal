import http from 'http';
import path from 'path';
import fs from 'fs';
import { getDatabase, closeDatabase, setCustomDatabasePath } from './database/connection';
import { MT5SyncService } from './mt5/sync-service';
import { AccountRepository } from './database/repositories/account-repo';
import { TradeRepository } from './database/repositories/trade-repo';
import { SettingsRepository } from './database/repositories/settings-repo';
import { StrategyRepository } from './database/repositories/strategy-repo';

function makeHttpRequest(options: http.RequestOptions, postData?: any): Promise<{ statusCode: number; data: any; raw: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let raw = '';
      res.on('data', chunk => { raw += chunk; });
      res.on('end', () => {
        let parsed = null;
        try {
          parsed = JSON.parse(raw);
        } catch {}
        resolve({ statusCode: res.statusCode || 0, data: parsed, raw });
      });
    });

    req.on('error', (err) => reject(err));
    req.setTimeout(5000, () => {
      req.destroy();
      reject(new Error('Request timed out'));
    });

    if (postData) {
      const body = typeof postData === 'string' ? postData : JSON.stringify(postData);
      req.setHeader('Content-Length', Buffer.byteLength(body));
      req.write(body);
    }
    req.end();
  });
}

async function runMT5IntegrationTests() {
  console.log('===============================================================');
  console.log('  Testing MT5 Synchronization & Multi-Account Data Isolation');
  console.log('===============================================================');

  // Setup isolated test database
  const testDbDir = path.join(__dirname, '../../.test-data');
  if (!fs.existsSync(testDbDir)) fs.mkdirSync(testDbDir, { recursive: true });
  const testDbPath = path.join(testDbDir, 'test-mt5.db');
  if (fs.existsSync(testDbPath)) {
    try { fs.unlinkSync(testDbPath); } catch {}
  }
  setCustomDatabasePath(testDbPath);

  const db = getDatabase();
  console.log('✓ Initialized clean SQLite test database');

  // 1. Setup multiple accounts:
  // Account A: Personal Live (IC Markets #882910)
  const personalAcc1 = AccountRepository.createPersonalAccount({
    name: 'IC Markets Live Journal',
    broker: 'IC Markets',
    account_number: '882910',
    currency: 'USD',
    initial_balance: 20000
  });

  // Account B: Funded Prop Account Phase 1 (FTMO #554433)
  const fundedAcc = AccountRepository.createFundedAccount({
    name: 'FTMO $100k Challenge',
    prop_firm_name: 'FTMO',
    account_number: '554433',
    account_size: 100000,
    currency: 'USD',
    createDefaultPhase: false
  });
  const ftmoPhase1 = AccountRepository.createFundedPhase({
    funded_account_id: fundedAcc.id,
    phase_type: 'challenge',
    account_size: 100000,
    name: 'Phase 1 Evaluation',
    starting_balance: 100000,
    current_balance: 100000,
    profit_target_amount: 10000,
    account_number: '554433'
  });

  // Account C: Personal Live Account 2 (Exness #112233)
  const personalAcc2 = AccountRepository.createPersonalAccount({
    name: 'Exness Personal Swing Journal',
    broker: 'Exness',
    account_number: '112233',
    currency: 'USD',
    initial_balance: 5000
  });

  console.log('✓ Seeded 3 distinct accounts (Personal 1, Funded Phase 1, Personal 2)');

  // Initialize MT5 Sync Service & Local API Server
  await MT5SyncService.initialize();
  const apiServer = MT5SyncService.getApiServer();
  const port = apiServer.getPort();
  console.log(`✓ Local MT5 API Server running strictly on 127.0.0.1:${port}`);

  // Test 1: Health check
  console.log('\n--- Test 1: GET /api/mt5/health ---');
  const healthRes = await makeHttpRequest({
    hostname: '127.0.0.1',
    port: port,
    path: '/api/mt5/health',
    method: 'GET'
  });
  if (healthRes.statusCode !== 200 || healthRes.data?.status !== 'OK') {
    throw new Error('Health check failed');
  }
  console.log('✓ Health check endpoint verified successfully!');

  // Test 2: Ingest Account Balances for all 3 accounts
  console.log('\n--- Test 2: Ingest Balances for Multi-Accounts ---');
  await makeHttpRequest({
    hostname: '127.0.0.1',
    port: port,
    path: '/api/mt5/account',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, {
    login: 882910,
    server: 'ICMarketsSC-Live01',
    broker: 'IC Markets',
    balance: 24500.00,
    equity: 24500.00
  });

  await makeHttpRequest({
    hostname: '127.0.0.1',
    port: port,
    path: '/api/mt5/account',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, {
    login: 554433,
    server: 'FTMO-Server2',
    broker: 'FTMO',
    balance: 104200.00,
    equity: 104200.00
  });

  const updatedAcc1 = AccountRepository.getPersonalAccount(personalAcc1.id);
  const updatedFunded = AccountRepository.getFundedPhases(fundedAcc.id)[0];
  if (updatedAcc1?.current_balance !== 24500) {
    throw new Error(`Personal Account 1 balance mismatch: ${updatedAcc1?.current_balance}`);
  }
  if (updatedFunded?.current_balance !== 104200) {
    throw new Error(`Funded Phase balance mismatch: ${updatedFunded?.current_balance}`);
  }
  console.log('✓ Balances correctly isolated and persisted for both Personal and Funded accounts!');

  // Test 3: Ingest Trades for Account 1 (IC Markets)
  console.log('\n--- Test 3: Ingest Trades for Account 1 (Personal #882910) ---');
  const acc1Deals = [
    {
      position_id: '1001',
      deal_id: '1001',
      order_id: '2001',
      symbol: 'XAUUSD',
      direction: 'BUY',
      volume: 1.0,
      entry_price: 2380.00,
      exit_price: 2390.00,
      gross_profit: 1000.00,
      commission: -7.00,
      swap: 0,
      net_pnl: 993.00,
      open_time: '2026-08-20 10:00:00',
      close_time: '2026-08-20 11:00:00',
      account_number: '882910',
      broker: 'IC Markets',
      server: 'ICMarketsSC-Live01'
    },
    {
      position_id: '1002',
      deal_id: '1002',
      order_id: '2002',
      symbol: 'EURUSD',
      direction: 'SELL',
      volume: 2.0,
      entry_price: 1.0850,
      exit_price: 1.0820,
      gross_profit: 600.00,
      commission: -10.00,
      swap: 0,
      net_pnl: 590.00,
      open_time: '2026-08-20 12:00:00',
      close_time: '2026-08-20 13:00:00',
      account_number: '882910',
      broker: 'IC Markets',
      server: 'ICMarketsSC-Live01'
    }
  ];

  const res1 = await makeHttpRequest({
    hostname: '127.0.0.1',
    port: port,
    path: '/api/mt5/deals',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { deals: acc1Deals, broker: 'IC Markets', account_number: '882910', server: 'ICMarketsSC-Live01' });

  if (res1.data?.imported !== 2) throw new Error('Failed to import Account 1 trades');
  console.log('✓ Account 1 trades imported:', res1.data.imported);

  // Test 4: Ingest Trades for Account 2 (FTMO Funded Phase)
  console.log('\n--- Test 4: Ingest Trades for Account 2 (FTMO #554433) ---');
  const acc2Deals = [
    {
      position_id: '5001',
      deal_id: '5001',
      order_id: '6001',
      symbol: 'US30',
      direction: 'BUY',
      volume: 5.0,
      entry_price: 40000.00,
      exit_price: 40200.00,
      gross_profit: 1000.00,
      commission: -15.00,
      swap: 0,
      net_pnl: 985.00,
      open_time: '2026-08-21 14:00:00',
      close_time: '2026-08-21 15:30:00',
      account_number: '554433',
      broker: 'FTMO',
      server: 'FTMO-Server2'
    }
  ];

  const res2 = await makeHttpRequest({
    hostname: '127.0.0.1',
    port: port,
    path: '/api/mt5/deals',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { deals: acc2Deals, broker: 'FTMO', account_number: '554433', server: 'FTMO-Server2' });

  if (res2.data?.imported !== 1) throw new Error('Failed to import Account 2 trades');
  console.log('✓ Account 2 trades imported:', res2.data.imported);

  // Test 5: Ingest Trades for Account 3 (Exness)
  console.log('\n--- Test 5: Ingest Trades for Account 3 (Exness #112233) ---');
  const acc3Deals = [
    {
      position_id: '7001',
      deal_id: '7001',
      order_id: '8001',
      symbol: 'GBPUSD',
      direction: 'BUY',
      volume: 0.5,
      entry_price: 1.2900,
      exit_price: 1.2950,
      gross_profit: 250.00,
      commission: -3.00,
      swap: 0,
      net_pnl: 247.00,
      open_time: '2026-08-22 08:00:00',
      close_time: '2026-08-22 09:00:00',
      account_number: '112233',
      broker: 'Exness',
      server: 'Exness-Real10'
    }
  ];

  const res3 = await makeHttpRequest({
    hostname: '127.0.0.1',
    port: port,
    path: '/api/mt5/deals',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { deals: acc3Deals, broker: 'Exness', account_number: '112233', server: 'Exness-Real10' });

  console.log('Account 3 Ingestion Response:', res3.statusCode, res3.data, res3.raw);
  if (res3.data?.imported !== 1) throw new Error('Failed to import Account 3 trades');
  console.log('✓ Account 3 trades imported:', res3.data.imported);

  // Test 6: Verify Absolute 100% Data Isolation Between Journals
  console.log('\n--- Test 6: Verify Strict 100% Data Isolation Across Journals ---');
  const acc1Trades = TradeRepository.getTrades({ accountId: personalAcc1.id });
  const acc2Trades = TradeRepository.getTrades({ fundedPhaseId: ftmoPhase1.id });
  const acc3Trades = TradeRepository.getTrades({ accountId: personalAcc2.id });

  console.log(`Account 1 trades count: ${acc1Trades.total} (Expected: 2)`);
  console.log(`Account 2 (FTMO) trades count: ${acc2Trades.total} (Expected: 1)`);
  console.log(`Account 3 (Exness) trades count: ${acc3Trades.total} (Expected: 1)`);

  if (acc1Trades.total !== 2 || !acc1Trades.trades.every(t => t.account_id === personalAcc1.id)) {
    throw new Error('Data isolation leak in Account 1');
  }
  if (acc2Trades.total !== 1 || !acc2Trades.trades.every(t => t.funded_phase_id === ftmoPhase1.id)) {
    throw new Error('Data isolation leak in Account 2');
  }
  if (acc3Trades.total !== 1 || !acc3Trades.trades.every(t => t.account_id === personalAcc2.id)) {
    throw new Error('Data isolation leak in Account 3');
  }

  // Cross-contamination verification:
  const acc1Symbols = acc1Trades.trades.map(t => t.symbol);
  const acc2Symbols = acc2Trades.trades.map(t => t.symbol);
  const acc3Symbols = acc3Trades.trades.map(t => t.symbol);

  if (acc1Symbols.includes('US30') || acc1Symbols.includes('GBPUSD')) {
    throw new Error('CRITICAL LEAK: Account 1 contains trades from other accounts!');
  }
  if (acc2Symbols.includes('XAUUSD') || acc2Symbols.includes('GBPUSD')) {
    throw new Error('CRITICAL LEAK: Account 2 contains trades from other accounts!');
  }
  if (acc3Symbols.includes('XAUUSD') || acc3Symbols.includes('US30')) {
    throw new Error('CRITICAL LEAK: Account 3 contains trades from other accounts!');
  }

  console.log('✓ 100% Data Isolation Verified! Zero trade cross-talk across personal and funded accounts.');

  // Test 7: Verify MT5 Metadata stored on every trade
  console.log('\n--- Test 7: Verify MT5 Metadata Columns on Trades ---');
  const sampleTrade = acc1Trades.trades[0];
  if (!sampleTrade.mt5_account_number || !sampleTrade.mt5_server || !sampleTrade.mt5_deal_id) {
    throw new Error('MT5 metadata columns (mt5_account_number, mt5_server, mt5_deal_id) are missing on trade record');
  }
  console.log('✓ MT5 metadata verified on trade:', {
    deal_id: sampleTrade.mt5_deal_id,
    account_number: sampleTrade.mt5_account_number,
    server: sampleTrade.mt5_server,
    broker: sampleTrade.mt5_broker
  });

  // Test 8: Duplicate Prevention
  console.log('\n--- Test 8: Duplicate Prevention Per Account ---');
  const dupRes = await makeHttpRequest({
    hostname: '127.0.0.1',
    port: port,
    path: '/api/mt5/deals',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { deals: acc1Deals, broker: 'IC Markets', account_number: '882910', server: 'ICMarketsSC-Live01' });

  if (dupRes.data?.imported !== 0 || dupRes.data?.skipped !== 2) {
    throw new Error(`Duplicate prevention failed. Imported: ${dupRes.data?.imported}, Skipped: ${dupRes.data?.skipped}`);
  }
  console.log('✓ Duplicate prevention verified: 0 duplicates created, 2 skipped.');

  // Test 9: Manual Journal Entry Data Preservation
  console.log('\n--- Test 9: Manual Journal Data Preservation on Resync ---');
  const tradeToEdit = acc1Trades.trades[0];
  const strategy = StrategyRepository.createStrategy('London Breakout', 'Breakout strategy');
  
  TradeRepository.updateTradeJournal(tradeToEdit.id, {
    strategy_id: strategy.id,
    notes: 'My essential manual notes that must never be overwritten by MT5!',
    setup: 'A+ Bullish Confirmation',
    emotion_before: 'Calm and focused',
    discipline: 9,
    confidence: 8
  }, ['HighProbability', 'KeyLevel'], ['LateEntry']);

  console.log('✓ Manually reviewed trade with strategy, notes, tags, and psychological metrics');

  // Re-sync the exact same trade
  await makeHttpRequest({
    hostname: '127.0.0.1',
    port: port,
    path: '/api/mt5/deals',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { deals: [acc1Deals[0]], broker: 'IC Markets', account_number: '882910', server: 'ICMarketsSC-Live01' });

  // Verify manual journal fields were completely preserved
  const reloadedTrade = TradeRepository.getTrade(tradeToEdit.id);
  if (
    reloadedTrade?.notes !== 'My essential manual notes that must never be overwritten by MT5!' ||
    reloadedTrade?.strategy_id !== strategy.id ||
    reloadedTrade?.setup !== 'A+ Bullish Confirmation' ||
    reloadedTrade?.discipline !== 9
  ) {
    throw new Error('CRITICAL FLAW: Re-syncing overwrote manual journal data!');
  }
  console.log('✓ Manual journal data 100% preserved during MT5 re-sync!');

  // Test 10: Disconnect & Reconnect Continuity
  console.log('\n--- Test 10: Disconnect and Reconnect Continuity ---');
  const conn1 = SettingsRepository.getMT5Connections().find(c => c.account_number === '882910');
  if (!conn1) throw new Error('Connection profile not found');

  // Disconnect
  SettingsRepository.updateMT5Connection(conn1.id, { status: 'DISCONNECTED', auto_sync_enabled: 0 });
  const disconnected = SettingsRepository.getMT5Connection(conn1.id);
  if (disconnected?.status !== 'DISCONNECTED') throw new Error('Failed to disconnect connection');
  console.log('✓ Disconnected MT5 account #882910');

  // Reconnect
  const reconnected = await MT5SyncService.connectAccount({
    broker: 'IC Markets',
    accountNumber: '882910',
    server: 'ICMarketsSC-Live01',
    targetAccountId: personalAcc1.id
  });

  if (reconnected.status !== 'CONNECTED' || reconnected.id !== conn1.id) {
    throw new Error('Reconnection created a duplicate profile or failed to restore status');
  }

  // Verify accounts count did not duplicate
  const allPersonal = AccountRepository.getPersonalAccounts();
  const matchingAccounts = allPersonal.filter(a => a.account_number === '882910');
  if (matchingAccounts.length !== 1) {
    throw new Error(`Reconnection duplicated accounts! Found ${matchingAccounts.length} accounts.`);
  }
  console.log('✓ Reconnected successfully into the existing journal without duplicating accounts!');

  // Test 11: Validation Rejection of Unassigned Trades
  console.log('\n--- Test 11: Validation Rejection of Unassigned Trades ---');
  try {
    TradeRepository.createTrade({
      symbol: 'XAUUSD',
      direction: 'BUY',
      volume: 1,
      entry_price: 2380,
      exit_price: 2390,
      open_time: '2026-08-23 10:00:00',
      close_time: '2026-08-23 11:00:00',
      gross_profit: 100,
      net_pnl: 100
      // Intentionally missing account_id and funded_phase_id
    });
    throw new Error('TradeRepository accepted unassigned trade!');
  } catch (err: any) {
    if (err.message.includes('Validation Error')) {
      console.log('✓ Validation correctly rejected unassigned trade:', err.message);
    } else {
      throw err;
    }
  }

  // Test 12: Audit Trail & Synchronization Logs
  console.log('\n--- Test 12: Synchronization Audit Logs ---');
  const syncLogs = SettingsRepository.getSyncLogs(50);
  console.log(`Total sync logs recorded: ${syncLogs.length}`);
  if (syncLogs.length === 0) {
    throw new Error('No synchronization audit logs found');
  }

  const latestLog = syncLogs[0];
  console.log('Latest Sync Log Entry:', {
    account_name: latestLog.account_name,
    account_number: latestLog.account_number,
    server: latestLog.server,
    status: latestLog.status,
    trades_fetched: latestLog.trades_fetched,
    trades_imported: latestLog.trades_imported,
    duplicates_skipped: latestLog.duplicates_skipped,
    duration_ms: latestLog.duration_ms
  });

  if (latestLog.trades_fetched === undefined || latestLog.duration_ms === undefined) {
    throw new Error('Sync log is missing rich duration or fetched trades metrics');
  }
  console.log('✓ Synchronization audit logs verified!');

  // Shutdown
  await apiServer.stop();
  closeDatabase();
  console.log('\n===============================================================');
  console.log('  ALL 12/12 MT5 INTEGRATION & MULTI-ACCOUNT ISOLATION TESTS PASSED!');
  console.log('===============================================================');
  process.exit(0);
}

runMT5IntegrationTests().catch((err) => {
  console.error('\n❌ Test Suite Failed:', err);
  process.exit(1);
});
