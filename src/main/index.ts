import { app, BrowserWindow, shell } from 'electron';
import path from 'path';
import fs from 'fs';
import { getDatabase, closeDatabase } from './database/connection';
import { registerIpcHandlers } from './ipc/handlers';
import { MT5SyncService } from './mt5/sync-service';
import { AccountRepository } from './database/repositories/account-repo';
import { StrategyRepository } from './database/repositories/strategy-repo';
import { SettingsRepository } from './database/repositories/settings-repo';

let mainWindow: BrowserWindow | null = null;

function seedInitialDefaults(): void {
  const db = getDatabase();

  // Check if personal accounts exist
  const personalAccounts = AccountRepository.getPersonalAccounts();
  if (personalAccounts.length === 0) {
    // Create default personal accounts and MT5 connection
    const mt5Mock = SettingsRepository.createMT5Connection({
      name: 'Default MT5 Demo Connection',
      account_number: 'DEMO-889214',
      broker: 'Development Simulated Broker',
      connection_type: 'mock',
      auto_sync_enabled: 1,
      sync_interval_minutes: 5
    });

    AccountRepository.createPersonalAccount({
      name: 'Personal Main Account',
      broker: 'IC Markets',
      currency: 'USD',
      initial_balance: 10000,
      mt5_connection_id: mt5Mock.id,
      notes: 'Primary personal discretionary account'
    });

    // Create default funded accounts
    const fundedAcc = AccountRepository.createFundedAccount({
      name: 'FTMO $100K Challenge',
      prop_firm_name: 'FTMO',
      account_size: 100000,
      currency: 'USD',
      notes: 'Standard 2-Step 100k Challenge'
    });

    AccountRepository.createFundedPhase({
      funded_account_id: fundedAcc.id,
      name: 'Phase 1 - Challenge',
      phase_type: 'challenge',
      starting_balance: 100000,
      account_size: 100000,
      profit_target_amount: 10000,
      profit_target_percent: 10,
      max_daily_loss_amount: 5000,
      max_daily_loss_percent: 5,
      max_overall_loss_amount: 10000,
      max_overall_loss_percent: 10,
      min_trading_days: 4,
      time_limit_days: 60,
      mt5_connection_id: mt5Mock.id,
      status: 'active'
    });

    AccountRepository.createFundedPhase({
      funded_account_id: fundedAcc.id,
      name: 'Phase 2 - Verification',
      phase_type: 'verification',
      starting_balance: 100000,
      account_size: 100000,
      profit_target_amount: 5000,
      profit_target_percent: 5,
      max_daily_loss_amount: 5000,
      max_daily_loss_percent: 5,
      max_overall_loss_amount: 10000,
      max_overall_loss_percent: 10,
      min_trading_days: 4,
      status: 'active'
    });
  }

  // Check if strategies exist
  const strategies = StrategyRepository.getStrategies();
  if (strategies.length === 0) {
    StrategyRepository.createStrategy(
      'London Liquidity Sweep',
      'A strategy looking for a liquidity sweep around the Asian session range followed by market structure confirmation during London open.',
      [
        'Asian range must be clearly established',
        'Liquidity must be swept at session open',
        'Market structure shift (MSS) must occur on 1m/5m',
        'Entry must happen after confirmation with fair value gap or order block',
        'Stop loss must be placed strictly beyond the sweep swing',
        'Minimum 1:2 Risk/Reward target',
        'No major high-impact news within 15 minutes of entry'
      ]
    );

    StrategyRepository.createStrategy(
      'Gold Breakout Continuation',
      'High momentum breakout following consolidation on XAUUSD with volume expansion during NY session.',
      [
        'Key consolidation zone defined on 15m chart',
        'Strong impulse candle breaking key high/low with high volume',
        'Pullback into broken resistance turned support',
        'Entry trigger on 1m confirmation candle',
        'Fixed 1:2.5 RR or trail to previous swing'
      ]
    );

    StrategyRepository.createStrategy(
      'NY Session Reversal',
      'Mean reversion setup capturing the NY reversal after London trend exhaustion.',
      [
        'London session expansion exhausted at key HTF level',
        'Divergence on momentum indicator / RSI',
        'Clear change of character (CHoCH)',
        'Risk defined to 1% account maximum'
      ]
    );
  }
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    title: "Sid's Trading Journal",
    width: 1400,
    height: 900,
    minWidth: 1080,
    minHeight: 700,
    backgroundColor: '#0c0e14',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.setMenuBarVisibility(false);

  // Show window immediately once ready, with safety fallback
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });
  setTimeout(() => {
    if (mainWindow && !mainWindow.isVisible()) {
      mainWindow.show();
    }
  }, 2000);

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url);
    return { action: 'deny' };
  });

  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
  const devServerUrl = 'http://127.0.0.1:5173';
  const indexPath = path.join(__dirname, '../../dist/index.html');

  if (isDev) {
    let retryCount = 0;
    const maxRetries = 8;

    const tryLoad = () => {
      mainWindow?.loadURL(devServerUrl).catch(() => {});
    };

    mainWindow.webContents.on('did-fail-load', () => {
      retryCount++;
      if (retryCount <= maxRetries) {
        setTimeout(() => {
          tryLoad();
        }, 500);
      } else {
        if (fs.existsSync(indexPath)) {
          mainWindow?.loadFile(indexPath);
        }
      }
    });

    mainWindow.webContents.on('did-finish-load', () => {
      mainWindow?.show();
    });

    tryLoad();
  } else {
    mainWindow.loadFile(indexPath);
  }
}

app.whenReady().then(async () => {
  // 1. Initialize SQLite Database & Defaults
  getDatabase();
  seedInitialDefaults();

  // 2. Register Secure IPC handlers
  registerIpcHandlers();

  // 3. Initialize MT5 Bridge & Auto-Sync
  await MT5SyncService.initialize();

  // 4. Create Desktop Window
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  closeDatabase();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
