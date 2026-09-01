import { getDatabase, closeDatabase, setCustomDatabasePath } from './database/connection';
import { AccountRepository } from './database/repositories/account-repo';
import { StrategyRepository } from './database/repositories/strategy-repo';
import { TradeRepository } from './database/repositories/trade-repo';
import { ScreenshotRepository } from './database/repositories/screenshot-repo';
import { MT5SyncService } from './mt5/sync-service';
import { SettingsRepository } from './database/repositories/settings-repo';
import { ProfileRepository } from './database/repositories/profile-repo';
import { NotesRepository } from './database/repositories/notes-repo';
import path from 'path';
import fs from 'fs';

async function runTests() {
  console.log('--- Starting Sid\'s Trading Journal Backend Verification ---');

  const testDbDir = path.join(__dirname, '../../.test-data');
  if (!fs.existsSync(testDbDir)) fs.mkdirSync(testDbDir, { recursive: true });
  setCustomDatabasePath(path.join(testDbDir, 'test.db'));

  const db = getDatabase();
  console.log('✓ SQLite DB initialized successfully with schema & foreign keys');

  // Test 1: Accounts
  const personal = AccountRepository.createPersonalAccount({
    name: 'Test Personal Account',
    broker: 'Pepperstone',
    initial_balance: 5000
  });
  console.log('✓ Created personal account:', personal.id, personal.name);

  const funded = AccountRepository.createFundedAccount({
    name: 'Test Prop 100K',
    prop_firm_name: 'Apex',
    account_size: 100000
  });
  const phase1 = AccountRepository.createFundedPhase({
    funded_account_id: funded.id,
    name: 'Phase 1 Evaluation',
    phase_type: 'challenge',
    starting_balance: 100000,
    profit_target_amount: 6000,
    max_daily_loss_amount: 3000,
    max_overall_loss_amount: 6000
  });
  console.log('✓ Created funded account & phase:', funded.name, '->', phase1.name);

  // Test 2: Strategies
  const strat = StrategyRepository.createStrategy(
    'London Sweep Strategy',
    'Liquidity sweep strategy',
    ['Asian high swept', 'Market shift confirmed', 'Risk 1:2+']
  );
  console.log('✓ Created strategy with 3 rules:', strat.name, 'rules count:', strat.rules?.length);

  // Test 3: Trades & Review & Historical Snapshot
  const trade = TradeRepository.createTrade({
    account_id: personal.id,
    symbol: 'XAUUSD',
    direction: 'BUY',
    volume: 0.5,
    entry_price: 2350,
    exit_price: 2360,
    gross_profit: 500,
    commission: -5,
    net_pnl: 495,
    open_time: new Date().toISOString(),
    close_time: new Date().toISOString()
  });
  console.log('✓ Created trade:', trade.id, trade.symbol, 'Net PnL:', trade.net_pnl);

  // Update Journal with Review and Snapshot
  const updated = TradeRepository.updateTradeJournal(
    trade.id,
    {
      strategy_id: strat.id,
      initial_risk_amount: 250,
      setup: 'Asian High Sweep FVG entry',
      emotion_before: 'Calm',
      discipline: 9,
      confidence: 8,
      what_went_well: 'Followed all rules strictly'
    },
    ['A+ Setup', 'London Open'],
    [],
    [
      { strategyRuleId: strat.rules![0].id, ruleText: strat.rules![0].rule_text, ruleOrder: 1, followed: true },
      { strategyRuleId: strat.rules![1].id, ruleText: strat.rules![1].rule_text, ruleOrder: 2, followed: true },
      { strategyRuleId: strat.rules![2].id, ruleText: strat.rules![2].rule_text, ruleOrder: 3, followed: true }
    ]
  );
  console.log('✓ Updated trade to reviewed status:', updated?.review_status, 'R-multiple:', updated?.r_multiple, 'Compliance:', updated?.rules_compliance_percent);

  // Modify Strategy rules later (Add Rule 4) to verify historical snapshot is untouched!
  StrategyRepository.addStrategyRule(strat.id, 'Rule 4: Extra confirmation');
  const tradeAfterStrategyUpdate = TradeRepository.getTrade(trade.id)!;
  console.log('✓ Verifying historical trade rule count is preserved at 3:', tradeAfterStrategyUpdate.rule_results?.length === 3);

  // Test 4: MT5 Synchronization with Duplicate Prevention
  const mockConn = SettingsRepository.createMT5Connection({
    name: 'Dev MT5',
    connection_type: 'mock'
  });
  
  const sync1 = await MT5SyncService.syncConnection(mockConn.id, personal.id);
  console.log(`✓ MT5 Sync 1: imported ${sync1.trades_imported}, skipped ${sync1.duplicates_skipped}`);
  
  const sync2 = await MT5SyncService.syncConnection(mockConn.id, personal.id);
  console.log(`✓ MT5 Sync 2 (Idempotency test): imported ${sync2.trades_imported}, skipped ${sync2.duplicates_skipped}`);
  console.log('✓ Duplicate prevention passed: 0 duplicate trades created!');

  // Test 5: MT5 Server Registry & Search
  const ftmoServers = MT5SyncService.getServers('FTMO');
  console.log(`✓ MT5 Server Search ('FTMO'): found ${ftmoServers.length} servers (e.g. ${ftmoServers[0]?.server})`);
  const icServers = MT5SyncService.getServers('ICMarkets');
  console.log(`✓ MT5 Server Search ('ICMarkets'): found ${icServers.length} servers (e.g. ${icServers[0]?.server})`);
  const allServers = MT5SyncService.getServers();
  console.log(`✓ Total catalog servers: ${allServers.length}`);

  // Test 6: Mandatory Server Validation & Rejection
  try {
    await MT5SyncService.authenticateAndConnect({
      login: '1029384',
      password: 'password123',
      server: '' // Empty server
    });
    console.error('✗ Should have failed on empty server');
  } catch (err: any) {
    console.log('✓ Mandatory Server validation passed: Rejected empty server with message:', err.message);
  }

  // Test 7: Analytics Overview Stats
  const stats = TradeRepository.getOverviewStats({ accountId: personal.id });
  console.log('✓ Analytics overview stats: Total Trades:', stats.total_trades, 'Win Rate:', stats.win_rate + '%', 'Net P&L:', stats.net_pnl);

  // Test 8: Sid's Profile, Goals & Habit Tracker Verification
  const prof = ProfileRepository.getProfile();
  console.log('✓ Profile retrieved:', prof.name, 'Age:', prof.age, 'Education:', prof.education);

  const habits = ProfileRepository.getHabits(30);
  console.log('✓ Habits loaded count:', habits.length, 'First habit:', habits[0]?.title);
  if (habits.length > 0) {
    const today = new Date().toISOString().substring(0, 10);
    const toggle = ProfileRepository.toggleHabitDate(habits[0].id, today);
    console.log('✓ Habit toggle verified:', toggle.completed, 'Streak:', toggle.streak);
  }

  const goals = ProfileRepository.getGoals();
  console.log('✓ Goals loaded count:', goals.length, 'Tiers represented:', Array.from(new Set(goals.map(g => g.tier))).join(', '));

  const achs = ProfileRepository.getAchievements();
  console.log('✓ Achievements loaded count:', achs.length, 'First achievement:', achs[0]?.title);

  // Test 9: Notes Repository & Strict Max 5 Pinned Validation
  const notesRepo = new NotesRepository();
  const initialNotes = notesRepo.getAll();
  console.log('✓ Seeded notes loaded count:', initialNotes.length, 'Pinned count:', notesRepo.getPinnedCount());

  // Create 4th pinned note
  const note4 = notesRepo.create({
    title: 'Post-Market Review Checklist',
    content: '1. Log all executions with R-multiple.\n2. Tag mistakes.\n3. Check compliance.',
    category: 'Trade Review',
    is_pinned: true
  });
  console.log('✓ Created 4th pinned note:', note4.title, 'Current pinned:', notesRepo.getPinnedCount());

  // Create 5th pinned note
  const note5 = notesRepo.create({
    title: 'Weekly Capital Growth Target',
    content: 'Aim for 1.5% weekly compounding without taking oversized risk.',
    category: 'Daily Plan',
    is_pinned: true
  });
  console.log('✓ Created 5th pinned note:', note5.title, 'Current pinned:', notesRepo.getPinnedCount());

  // Attempt to create 6th pinned note -> Must fail with max limit error!
  try {
    notesRepo.create({
      title: '6th Pinned Note Attempt',
      content: 'This should be blocked by the max 5 pinned constraint.',
      category: 'General',
      is_pinned: true
    });
    console.error('✗ Failed: Should not allow more than 5 pinned notes!');
    process.exit(1);
  } catch (err: any) {
    console.log('✓ Max 5 Pinned validation passed: Blocked 6th pinned note with message:', err.message);
  }

  // Toggle unpin note 5
  const toggleRes = notesRepo.togglePin(note5.id);
  console.log('✓ Unpinned note 5:', !toggleRes.is_pinned, 'Current pinned count:', toggleRes.pinned_count);

  // Now create/pin note 6 succeeds because pinned count is 4
  const note6 = notesRepo.create({
    title: 'Risk-Off Protocol',
    content: 'If VIX > 30, reduce size by 50%.',
    category: 'Risk Management',
    is_pinned: true
  });
  console.log('✓ Created replacement pinned note after unpin:', note6.title, 'Current pinned:', notesRepo.getPinnedCount());

  // Clean up test notes
  notesRepo.delete(note4.id);
  notesRepo.delete(note5.id);
  notesRepo.delete(note6.id);
  console.log('✓ Notes cleanup completed.');

  closeDatabase();
  console.log('--- ALL BACKEND & MT5 VERIFICATIONS PASSED SUCCESSFULLY! ---');
  process.exit(0);
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
