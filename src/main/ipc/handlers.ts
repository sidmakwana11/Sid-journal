import fs from 'fs';
import http from 'http';
import { ipcMain, dialog, app } from 'electron';
import { IPC_CHANNELS } from './channels';
import { AccountRepository } from '../database/repositories/account-repo';
import { StrategyRepository } from '../database/repositories/strategy-repo';
import { TradeRepository } from '../database/repositories/trade-repo';
import { TagRepository } from '../database/repositories/tag-repo';
import { DailyReviewRepository } from '../database/repositories/daily-review-repo';
import { SettingsRepository } from '../database/repositories/settings-repo';
import { ProfileRepository } from '../database/repositories/profile-repo';
import { NotesRepository } from '../database/repositories/notes-repo';
import { ScreenshotManager } from '../storage/screenshot-manager';
import { ScreenshotRepository } from '../database/repositories/screenshot-repo';
import { MT5SyncService } from '../mt5/sync-service';
import { MT5ReportParser } from '../mt5/mt5-report-parser';
import { getPythonSyncScript, getMql5EaScript } from '../mt5/mt5-scripts';
import { BackupService } from '../services/backup-service';
import { CsvExportService } from '../services/csv-export-service';
import { getDatabasePath } from '../database/connection';

export function registerIpcHandlers(): void {
  // Accounts
  ipcMain.handle(IPC_CHANNELS.ACCOUNTS_GET_PERSONAL, async () => {
    return AccountRepository.getPersonalAccounts();
  });

  ipcMain.handle(IPC_CHANNELS.ACCOUNTS_CREATE_PERSONAL, async (_, data) => {
    if (!data || !data.name) throw new Error('Account name is required.');
    return AccountRepository.createPersonalAccount(data);
  });

  ipcMain.handle(IPC_CHANNELS.ACCOUNTS_UPDATE_PERSONAL, async (_, { id, data }) => {
    if (!id) throw new Error('Account ID is required.');
    return AccountRepository.updatePersonalAccount(id, data);
  });

  ipcMain.handle(IPC_CHANNELS.ACCOUNTS_DELETE_PERSONAL, async (_, id) => {
    if (!id) throw new Error('Account ID is required.');
    return AccountRepository.deletePersonalAccount(id);
  });

  // Funded Accounts & Phases
  ipcMain.handle(IPC_CHANNELS.FUNDED_GET_ACCOUNTS, async () => {
    return AccountRepository.getFundedAccounts();
  });

  ipcMain.handle(IPC_CHANNELS.FUNDED_CREATE_ACCOUNT, async (_, data) => {
    if (!data || !data.name) throw new Error('Funded account name is required.');
    return AccountRepository.createFundedAccount(data);
  });

  ipcMain.handle(IPC_CHANNELS.FUNDED_UPDATE_ACCOUNT, async (_, { id, data }) => {
    if (!id) throw new Error('Funded account ID is required.');
    return AccountRepository.updateFundedAccount(id, data);
  });

  ipcMain.handle(IPC_CHANNELS.FUNDED_DELETE_ACCOUNT, async (_, id) => {
    if (!id) throw new Error('Funded account ID is required.');
    return AccountRepository.deleteFundedAccount(id);
  });

  ipcMain.handle(IPC_CHANNELS.FUNDED_GET_PHASES, async (_, fundedAccountId) => {
    return AccountRepository.getFundedPhases(fundedAccountId);
  });

  ipcMain.handle(IPC_CHANNELS.FUNDED_CREATE_PHASE, async (_, data) => {
    if (!data || !data.funded_account_id || !data.name) {
      throw new Error('Funded account ID and phase name are required.');
    }
    return AccountRepository.createFundedPhase(data);
  });

  ipcMain.handle(IPC_CHANNELS.FUNDED_UPDATE_PHASE, async (_, { id, data }) => {
    if (!id) throw new Error('Phase ID is required.');
    return AccountRepository.updateFundedPhase(id, data);
  });

  ipcMain.handle(IPC_CHANNELS.FUNDED_DELETE_PHASE, async (_, id) => {
    if (!id) throw new Error('Phase ID is required.');
    return AccountRepository.deleteFundedPhase(id);
  });

  // Strategies
  ipcMain.handle(IPC_CHANNELS.STRATEGIES_GET_ALL, async (_, filters) => {
    return StrategyRepository.getStrategies(filters);
  });

  ipcMain.handle(IPC_CHANNELS.STRATEGIES_GET_BY_ID, async (_, id) => {
    if (!id) throw new Error('Strategy ID is required.');
    return StrategyRepository.getStrategy(id);
  });

  ipcMain.handle(IPC_CHANNELS.STRATEGIES_CREATE, async (_, { name, description, rules }) => {
    if (!name) throw new Error('Strategy name is required.');
    return StrategyRepository.createStrategy(name, description, rules);
  });

  ipcMain.handle(IPC_CHANNELS.STRATEGIES_UPDATE, async (_, { id, name, description, rules }) => {
    if (!id) throw new Error('Strategy ID is required.');
    return StrategyRepository.updateStrategy(id, name, description, rules);
  });

  ipcMain.handle(IPC_CHANNELS.STRATEGIES_DELETE, async (_, id) => {
    if (!id) throw new Error('Strategy ID is required.');
    return StrategyRepository.deleteStrategy(id);
  });

  ipcMain.handle(IPC_CHANNELS.STRATEGIES_ADD_RULE, async (_, { strategyId, ruleText }) => {
    if (!strategyId || !ruleText) throw new Error('Strategy ID and rule text are required.');
    return StrategyRepository.addStrategyRule(strategyId, ruleText);
  });

  ipcMain.handle(IPC_CHANNELS.STRATEGIES_UPDATE_RULE, async (_, { id, ruleText }) => {
    if (!id || !ruleText) throw new Error('Rule ID and rule text are required.');
    return StrategyRepository.updateStrategyRule(id, ruleText);
  });

  ipcMain.handle(IPC_CHANNELS.STRATEGIES_DELETE_RULE, async (_, id) => {
    if (!id) throw new Error('Rule ID is required.');
    return StrategyRepository.deleteStrategyRule(id);
  });

  ipcMain.handle(IPC_CHANNELS.STRATEGIES_REORDER_RULES, async (_, { strategyId, ruleIds }) => {
    if (!strategyId || !Array.isArray(ruleIds)) throw new Error('Strategy ID and ruleIds array are required.');
    return StrategyRepository.reorderStrategyRules(strategyId, ruleIds);
  });

  // Trades
  ipcMain.handle(IPC_CHANNELS.TRADES_GET_ALL, async (_, filters) => {
    return TradeRepository.getTrades(filters || {});
  });

  ipcMain.handle(IPC_CHANNELS.TRADES_GET_BY_ID, async (_, id) => {
    if (!id) throw new Error('Trade ID is required.');
    return TradeRepository.getTrade(id);
  });

  ipcMain.handle(IPC_CHANNELS.TRADES_GET_ADJACENT, async (_, { tradeId, filters }) => {
    if (!tradeId) throw new Error('Trade ID is required.');
    return TradeRepository.getAdjacentTradeIds(tradeId, filters || {});
  });

  ipcMain.handle(IPC_CHANNELS.TRADES_CREATE, async (_, { data, tags, mistakes }) => {
    return TradeRepository.createTrade(data, tags || [], mistakes || []);
  });

  ipcMain.handle(IPC_CHANNELS.TRADES_UPDATE_JOURNAL, async (_, { id, data, tags, mistakes, ruleChecklist }) => {
    if (!id) throw new Error('Trade ID is required.');
    return TradeRepository.updateTradeJournal(id, data, tags, mistakes, ruleChecklist);
  });

  ipcMain.handle(IPC_CHANNELS.TRADES_DELETE, async (_, id) => {
    if (!id) throw new Error('Trade ID is required.');
    return TradeRepository.deleteTrade(id);
  });

  ipcMain.handle(IPC_CHANNELS.TRADES_GET_OVERVIEW_STATS, async (_, filters) => {
    return TradeRepository.getOverviewStats(filters || {});
  });

  ipcMain.handle(IPC_CHANNELS.TRADES_GET_EQUITY_CURVE, async (_, filters) => {
    return TradeRepository.getEquityCurve(filters || {});
  });

  ipcMain.handle(IPC_CHANNELS.TRADES_GET_DAILY_PNL, async (_, filters) => {
    return TradeRepository.getDailyPnL(filters || {});
  });

  ipcMain.handle(IPC_CHANNELS.TRADES_GET_SYMBOL_STATS, async (_, filters) => {
    return TradeRepository.getSymbolStats(filters || {});
  });

  ipcMain.handle(IPC_CHANNELS.TRADES_GET_DIRECTION_STATS, async (_, filters) => {
    return TradeRepository.getDirectionStats(filters || {});
  });

  ipcMain.handle(IPC_CHANNELS.TRADES_GET_SESSION_STATS, async (_, filters) => {
    return TradeRepository.getSessionStats(filters || {});
  });

  ipcMain.handle(IPC_CHANNELS.TRADES_GET_DAY_OF_WEEK_STATS, async (_, filters) => {
    return TradeRepository.getDayOfWeekStats(filters || {});
  });

  ipcMain.handle(IPC_CHANNELS.TRADES_GET_MISTAKE_STATS, async (_, filters) => {
    return TradeRepository.getMistakeAnalytics(filters || {});
  });

  // Screenshots
  ipcMain.handle(IPC_CHANNELS.SCREENSHOTS_GET, async (_, tradeId) => {
    if (!tradeId) throw new Error('Trade ID is required.');
    return ScreenshotManager.getScreenshotData(tradeId);
  });

  ipcMain.handle(IPC_CHANNELS.SCREENSHOTS_GET_ALL, async (_, tradeId) => {
    if (!tradeId) throw new Error('Trade ID is required.');
    return ScreenshotManager.getScreenshotsData(tradeId);
  });

  ipcMain.handle(IPC_CHANNELS.SCREENSHOTS_SAVE, async (_, { tradeId, base64Data, filename, mimeType, timeframeTag, caption }) => {
    if (!tradeId || !base64Data) throw new Error('Trade ID and image data are required.');
    const buffer = Buffer.from(base64Data, 'base64');
    return ScreenshotManager.saveScreenshot(
      tradeId, 
      buffer, 
      filename || 'screenshot.png', 
      mimeType || 'image/png',
      timeframeTag || 'entry',
      caption
    );
  });

  ipcMain.handle(IPC_CHANNELS.SCREENSHOTS_DELETE, async (_, tradeId) => {
    if (!tradeId) throw new Error('Trade ID is required.');
    return ScreenshotManager.deleteScreenshot(tradeId);
  });

  ipcMain.handle(IPC_CHANNELS.SCREENSHOTS_DELETE_BY_ID, async (_, screenshotId) => {
    if (!screenshotId) throw new Error('Screenshot ID is required.');
    return ScreenshotManager.deleteScreenshotById(screenshotId);
  });

  ipcMain.handle(IPC_CHANNELS.SCREENSHOTS_UPDATE, async (_, { id, timeframeTag, caption, sortOrder }) => {
    if (!id) throw new Error('Screenshot ID is required.');
    return ScreenshotRepository.updateScreenshot(id, { 
      timeframe_tag: timeframeTag, 
      caption, 
      sort_order: sortOrder 
    });
  });

  // Tags & Mistakes
  ipcMain.handle(IPC_CHANNELS.TAGS_GET_ALL, async () => {
    return TagRepository.getTags();
  });

  ipcMain.handle(IPC_CHANNELS.TAGS_CREATE, async (_, { name, color }) => {
    if (!name) throw new Error('Tag name is required.');
    return TagRepository.createTag(name, color);
  });

  ipcMain.handle(IPC_CHANNELS.MISTAKES_GET_ALL, async () => {
    return TagRepository.getMistakes();
  });

  ipcMain.handle(IPC_CHANNELS.MISTAKES_CREATE, async (_, name) => {
    if (!name) throw new Error('Mistake name is required.');
    return TagRepository.createMistake(name);
  });

  // Calendar & Daily Reviews
  ipcMain.handle(IPC_CHANNELS.CALENDAR_GET_DAILY_REVIEW, async (_, { date, accountId, fundedPhaseId }) => {
    if (!date) throw new Error('Date is required.');
    return DailyReviewRepository.getDailyReview(date, accountId, fundedPhaseId);
  });

  ipcMain.handle(IPC_CHANNELS.CALENDAR_SAVE_DAILY_REVIEW, async (_, { date, data, accountId, fundedPhaseId }) => {
    if (!date) throw new Error('Date is required.');
    return DailyReviewRepository.saveDailyReview(date, data, accountId, fundedPhaseId);
  });

  ipcMain.handle(IPC_CHANNELS.CALENDAR_GET_MONTHLY_SUMMARY, async (_, { year, month, accountId, fundedPhaseId }) => {
    return DailyReviewRepository.getMonthlySummary(year, month, accountId, fundedPhaseId);
  });

  // MT5 & Sync
  ipcMain.handle(IPC_CHANNELS.MT5_GET_SERVERS, async (_, query) => {
    return MT5SyncService.getServers(query || '');
  });

  ipcMain.handle(IPC_CHANNELS.MT5_VERIFY_AND_CONNECT, async (_, data) => {
    if (!data) throw new Error('No connection parameters provided.');
    return MT5SyncService.authenticateAndConnect(data);
  });

  ipcMain.handle(IPC_CHANNELS.MT5_GET_CONNECTIONS, async () => {
    return SettingsRepository.getMT5Connections();
  });

  ipcMain.handle(IPC_CHANNELS.MT5_CREATE_CONNECTION, async (_, data) => {
    return SettingsRepository.createMT5Connection(data);
  });

  ipcMain.handle(IPC_CHANNELS.MT5_CONNECT_ACCOUNT, async (_, data) => {
    if (!data || !data.broker || !data.accountNumber) {
      throw new Error('Broker name and Account Number/ID are required.');
    }
    return MT5SyncService.connectAccount(data);
  });

  ipcMain.handle(IPC_CHANNELS.MT5_UPDATE_CONNECTION, async (_, { id, data }) => {
    return SettingsRepository.updateMT5Connection(id, data);
  });

  ipcMain.handle(IPC_CHANNELS.MT5_DELETE_CONNECTION, async (_, id) => {
    return SettingsRepository.deleteMT5Connection(id);
  });

  ipcMain.handle(IPC_CHANNELS.MT5_SYNC_NOW, async (_, params?: { connectionId?: string; accountId?: string; fundedPhaseId?: string }) => {
    let connectionId = params?.connectionId;
    if (!connectionId) {
      const connections = SettingsRepository.getMT5Connections();
      if (connections.length === 0) {
        return {
          connection_id: 'none',
          status: 'ERROR',
          trades_imported: 0,
          duplicates_skipped: 0,
          errors: 1,
          message: 'No MT5 connections configured. Please connect an MT5 account in Settings.',
          timestamp: new Date().toISOString()
        };
      }
      connectionId = connections[0].id;
    }
    return MT5SyncService.syncConnection(connectionId, params?.accountId, params?.fundedPhaseId);
  });

  ipcMain.handle(IPC_CHANNELS.MT5_GET_BRIDGE_STATUS, async () => {
    return MT5SyncService.getBridgeStatus();
  });

  ipcMain.handle(IPC_CHANNELS.MT5_GET_STATUS, async () => {
    return MT5SyncService.getStatus();
  });

  ipcMain.handle(IPC_CHANNELS.MT5_GET_OPEN_POSITIONS, async () => {
    return MT5SyncService.getOpenPositions();
  });

  ipcMain.handle(IPC_CHANNELS.MT5_GET_SCRIPTS, async (_, { broker, accountNumber, server }) => {
    const status = MT5SyncService.getStatus();
    const port = status.port || 3847;
    const bridgeUrl = `http://127.0.0.1:${port}`;
    return {
      pythonScript: getPythonSyncScript(bridgeUrl, broker, accountNumber, server),
      mql5Script: getMql5EaScript(bridgeUrl),
      bridgeUrl,
      port
    };
  });

  ipcMain.handle(IPC_CHANNELS.MT5_IMPORT_FILE, async (_, { filePath, fileContent, targetAccountId, targetFundedPhaseId }) => {
    let content = fileContent;
    let fileName = filePath || '';

    if (!content && !filePath) {
      const result = await dialog.showOpenDialog({
        title: 'Select MetaTrader 5 History Report (HTML or CSV)',
        filters: [
          { name: 'MT5 History Reports (*.html, *.htm, *.csv, *.txt)', extensions: ['html', 'htm', 'csv', 'txt'] },
          { name: 'All Files', extensions: ['*'] }
        ],
        properties: ['openFile']
      });

      if (result.canceled || result.filePaths.length === 0) {
        return { canceled: true, imported: 0, skipped: 0 };
      }

      fileName = result.filePaths[0];
      content = fs.readFileSync(fileName, 'utf8');
    } else if (filePath && !content) {
      content = fs.readFileSync(filePath, 'utf8');
    }

    const isHtml = content.includes('<html') || content.includes('<table') || fileName.endsWith('.html') || fileName.endsWith('.htm');
    const parsed = isHtml ? MT5ReportParser.parseHtmlReport(content) : MT5ReportParser.parseCsvReport(content);

    if (parsed.trades.length === 0) {
      throw new Error('No valid closed trade records found in this file. Please make sure to export your MetaTrader 5 History Report as HTML or CSV.');
    }

    let accId = targetAccountId;
    let phaseId = targetFundedPhaseId;
    if (!accId && !phaseId && (parsed.accountNumber || parsed.broker)) {
      const match = MT5SyncService.findMatchingAccount(parsed.broker, parsed.accountNumber);
      accId = match.targetAccountId;
      phaseId = match.targetFundedPhaseId;
    }

    const syncResult = await MT5SyncService.processIncomingTrades(
      parsed.trades,
      'file_import',
      accId,
      phaseId
    );

    return {
      canceled: false,
      success: true,
      imported: syncResult.trades_imported,
      skipped: syncResult.duplicates_skipped,
      total_found: parsed.trades.length,
      broker: parsed.broker,
      accountNumber: parsed.accountNumber
    };
  });

  ipcMain.handle(IPC_CHANNELS.MT5_TEST_BRIDGE, async () => {
    const status = MT5SyncService.getStatus();
    const port = status.port || 3847;

    return new Promise((resolve) => {
      const req = http.get(`http://127.0.0.1:${port}/api/mt5/health`, (res) => {
        let raw = '';
        res.on('data', chunk => { raw += chunk; });
        res.on('end', () => {
          try {
            const data = JSON.parse(raw);
            resolve({ success: true, port, data, message: `Local MT5 API is active & healthy on 127.0.0.1:${port}` });
          } catch {
            resolve({ success: true, port, message: `Local MT5 API responded with HTTP ${res.statusCode}` });
          }
        });
      });
      req.on('error', (err) => {
        resolve({ success: false, port, error: err.message, message: `Could not reach local MT5 API on 127.0.0.1:${port}` });
      });
      req.setTimeout(3000, () => {
        req.destroy();
        resolve({ success: false, port, message: `Connection timed out on 127.0.0.1:${port}` });
      });
    });
  });

  ipcMain.handle(IPC_CHANNELS.MT5_GET_SYNC_LOGS, async (_, limit?: number) => {
    return SettingsRepository.getSyncLogs(limit || 50);
  });

  ipcMain.handle(IPC_CHANNELS.MT5_CLEAR_SYNC_LOGS, async () => {
    return SettingsRepository.clearSyncLogs();
  });

  // Settings
  ipcMain.handle(IPC_CHANNELS.SETTINGS_GET, async () => {
    return SettingsRepository.getSettings();
  });

  ipcMain.handle(IPC_CHANNELS.SETTINGS_SET, async (_, { key, value }) => {
    if (!key) throw new Error('Setting key is required.');
    SettingsRepository.setSetting(key, value);
    if (key === 'auto_sync_interval') {
      MT5SyncService.setupAutoSync();
    }
    return true;
  });

  // Profile & Details
  ipcMain.handle(IPC_CHANNELS.PROFILE_GET, async () => {
    return ProfileRepository.getProfile();
  });

  ipcMain.handle(IPC_CHANNELS.PROFILE_UPDATE, async (_, data) => {
    return ProfileRepository.updateProfile(data || {});
  });

  // Achievements
  ipcMain.handle(IPC_CHANNELS.PROFILE_GET_ACHIEVEMENTS, async () => {
    return ProfileRepository.getAchievements();
  });

  ipcMain.handle(IPC_CHANNELS.PROFILE_CREATE_ACHIEVEMENT, async (_, data) => {
    return ProfileRepository.createAchievement(data || {});
  });

  ipcMain.handle(IPC_CHANNELS.PROFILE_UPDATE_ACHIEVEMENT, async (_, { id, data }) => {
    if (!id) throw new Error('Achievement ID is required.');
    return ProfileRepository.updateAchievement(id, data || {});
  });

  ipcMain.handle(IPC_CHANNELS.PROFILE_DELETE_ACHIEVEMENT, async (_, id) => {
    if (!id) throw new Error('Achievement ID is required.');
    return ProfileRepository.deleteAchievement(id);
  });

  // Goals
  ipcMain.handle(IPC_CHANNELS.PROFILE_GET_GOALS, async (_, tier) => {
    return ProfileRepository.getGoals(tier);
  });

  ipcMain.handle(IPC_CHANNELS.PROFILE_CREATE_GOAL, async (_, data) => {
    return ProfileRepository.createGoal(data || {});
  });

  ipcMain.handle(IPC_CHANNELS.PROFILE_UPDATE_GOAL, async (_, { id, data }) => {
    if (!id) throw new Error('Goal ID is required.');
    return ProfileRepository.updateGoal(id, data || {});
  });

  ipcMain.handle(IPC_CHANNELS.PROFILE_DELETE_GOAL, async (_, id) => {
    if (!id) throw new Error('Goal ID is required.');
    return ProfileRepository.deleteGoal(id);
  });

  // Habits & Habit Tracking
  ipcMain.handle(IPC_CHANNELS.PROFILE_GET_HABITS, async (_, daysWindow) => {
    return ProfileRepository.getHabits(daysWindow || 30);
  });

  ipcMain.handle(IPC_CHANNELS.PROFILE_CREATE_HABIT, async (_, data) => {
    return ProfileRepository.createHabit(data || {});
  });

  ipcMain.handle(IPC_CHANNELS.PROFILE_UPDATE_HABIT, async (_, { id, data }) => {
    if (!id) throw new Error('Habit ID is required.');
    return ProfileRepository.updateHabit(id, data || {});
  });

  ipcMain.handle(IPC_CHANNELS.PROFILE_DELETE_HABIT, async (_, id) => {
    if (!id) throw new Error('Habit ID is required.');
    return ProfileRepository.deleteHabit(id);
  });

  ipcMain.handle(IPC_CHANNELS.PROFILE_TOGGLE_HABIT_DATE, async (_, { habitId, date }) => {
    if (!habitId || !date) throw new Error('Habit ID and date are required.');
    return ProfileRepository.toggleHabitDate(habitId, date);
  });

  // Notes & Pinning
  const notesRepo = new NotesRepository();

  ipcMain.handle(IPC_CHANNELS.NOTES_GET_ALL, async (_, filters) => {
    return notesRepo.getAll(filters);
  });

  ipcMain.handle(IPC_CHANNELS.NOTES_GET_BY_ID, async (_, id) => {
    if (!id) throw new Error('Note ID is required.');
    return notesRepo.getById(id);
  });

  ipcMain.handle(IPC_CHANNELS.NOTES_CREATE, async (_, data) => {
    if (!data || !data.title || !data.content) {
      throw new Error('Title and content are required for notes.');
    }
    return notesRepo.create(data);
  });

  ipcMain.handle(IPC_CHANNELS.NOTES_UPDATE, async (_, { id, data }) => {
    if (!id) throw new Error('Note ID is required.');
    return notesRepo.update(id, data);
  });

  ipcMain.handle(IPC_CHANNELS.NOTES_DELETE, async (_, id) => {
    if (!id) throw new Error('Note ID is required.');
    return notesRepo.delete(id);
  });

  ipcMain.handle(IPC_CHANNELS.NOTES_TOGGLE_PIN, async (_, id) => {
    if (!id) throw new Error('Note ID is required.');
    return notesRepo.togglePin(id);
  });

  // Backups
  ipcMain.handle(IPC_CHANNELS.BACKUP_EXPORT, async () => {
    const result = await dialog.showSaveDialog({
      title: "Export Sid's Trading Journal Backup",
      defaultPath: `sids_trading_journal_backup_${new Date().toISOString().substring(0, 10)}.stjbackup`,
      filters: [{ name: 'Trading Journal Backup (*.stjbackup)', extensions: ['stjbackup', 'zip'] }]
    });

    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }

    const exportRes = await BackupService.exportBackup(result.filePath);
    return { canceled: false, ...exportRes };
  });

  ipcMain.handle(IPC_CHANNELS.BACKUP_IMPORT, async () => {
    const result = await dialog.showOpenDialog({
      title: "Import Sid's Trading Journal Backup",
      filters: [{ name: 'Trading Journal Backup (*.stjbackup, *.zip)', extensions: ['stjbackup', 'zip'] }],
      properties: ['openFile']
    });

    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true };
    }

    const importRes = await BackupService.importBackup(result.filePaths[0]);
    return { canceled: false, ...importRes };
  });

  // CSV Export
  ipcMain.handle(IPC_CHANNELS.EXPORT_CSV, async (_, { type, accountId, fundedPhaseId }) => {
    const defaultName = type === 'journal' 
      ? `trading_journal_${new Date().toISOString().substring(0, 10)}.csv`
      : `trades_export_${new Date().toISOString().substring(0, 10)}.csv`;

    const result = await dialog.showSaveDialog({
      title: `Export ${type === 'journal' ? 'Journal' : 'Trades'} CSV`,
      defaultPath: defaultName,
      filters: [{ name: 'CSV File (*.csv)', extensions: ['csv'] }]
    });

    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }

    if (type === 'journal') {
      return CsvExportService.exportJournalCsv(result.filePath);
    } else {
      return CsvExportService.exportTradesCsv(result.filePath, accountId, fundedPhaseId);
    }
  });

  // System info
  ipcMain.handle(IPC_CHANNELS.SYSTEM_GET_INFO, async () => {
    return {
      appName: "Sid's Trading Journal",
      version: '1.0.0',
      electronVersion: process.versions.electron,
      nodeVersion: process.versions.node,
      dbPath: getDatabasePath(),
      screenshotsDir: ScreenshotManager.getStorageDirectory(),
      platform: process.platform,
      isPackaged: app.isPackaged
    };
  });
}
