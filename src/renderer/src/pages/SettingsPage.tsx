import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, 
  Database, 
  Download, 
  Upload, 
  RefreshCw, 
  FileText, 
  ShieldCheck, 
  Plus, 
  Trash2, 
  Info,
  Sun,
  Moon,
  Laptop,
  Check,
  Copy,
  Terminal,
  Activity,
  Code2,
  ExternalLink,
  Sparkles,
  Layers,
  Wallet,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Zap,
  FolderOpen,
  Eye,
  EyeOff,
  Lock,
  Key,
  Server,
  History,
  Power,
  PowerOff,
  RotateCcw
} from 'lucide-react';
import { useAccount } from '../context/AccountContext';
import { useTheme, Theme } from '../context/ThemeContext';
import { MT5Connection, MT5SyncLog } from '../types';
import { ServerDropdown } from '../components/common/ServerDropdown';
import { isPropFailed } from '../utils/propStatus';

interface SettingsPageProps {
  onNavigateTab?: (tab: string) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ onNavigateTab }) => {
  const { 
    personalAccounts, 
    fundedAccounts, 
    setSelectedTarget,
    refreshAccounts,
    globalRefreshKey, 
    triggerGlobalRefresh, 
    isSyncing, 
    syncNow 
  } = useAccount();
  const { theme, setTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<'general' | 'mt5' | 'backup' | 'about'>('mt5');

  // Settings
  const [currency, setCurrency] = useState('USD');
  const [timezone, setTimezone] = useState('UTC');
  const [autoSyncInterval, setAutoSyncInterval] = useState('5');
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  // MT5 Connect State
  const [connections, setConnections] = useState<MT5Connection[]>([]);
  const [brokerName, setBrokerName] = useState('FTMO');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountPassword, setAccountPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [serverName, setServerName] = useState('');
  const [targetWorkspace, setTargetWorkspace] = useState<string>('auto'); // 'auto' | 'acc_<id>' | 'phase_<id>'
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectMessage, setConnectMessage] = useState<string | null>(null);

  // File Import State
  const [isImportingFile, setIsImportingFile] = useState(false);
  const [importResultMessage, setImportResultMessage] = useState<string | null>(null);

  // Bridge Status & Diagnostics
  const [bridgeStatus, setBridgeStatus] = useState<{ isRunning: boolean; port: number }>({ isRunning: true, port: 8189 });
  const [scripts, setScripts] = useState<{ pythonScript: string; mql5Script: string; bridgeUrl: string; port: number } | null>(null);
  const [activeGuideTab, setActiveGuideTab] = useState<'import' | 'ea' | 'python'>('import');
  const [copiedScript, setCopiedScript] = useState<string | null>(null);
  const [bridgeTestStatus, setBridgeTestStatus] = useState<{ testing: boolean; result: any | null }>({ testing: false, result: null });

  // Sync Audit Logs State
  const [syncLogs, setSyncLogs] = useState<MT5SyncLog[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);

  // System info
  const [sysInfo, setSysInfo] = useState<any>(null);

  const loadSyncLogs = async () => {
    if (window.tradingJournal?.mt5?.getSyncLogs) {
      setIsLoadingLogs(true);
      try {
        const logs = await window.tradingJournal.mt5.getSyncLogs(50);
        setSyncLogs(logs);
      } catch (err) {
        console.error('Failed to load sync logs:', err);
      } finally {
        setIsLoadingLogs(false);
      }
    }
  };

  useEffect(() => {
    if (!window.tradingJournal) return;

    window.tradingJournal.settings.get().then(s => {
      if (s['currency']) setCurrency(s['currency']);
      if (s['timezone']) setTimezone(s['timezone']);
      if (s['auto_sync_interval']) setAutoSyncInterval(s['auto_sync_interval']);
    });

    window.tradingJournal.mt5.getConnections().then(setConnections);
    window.tradingJournal.mt5.getBridgeStatus().then(setBridgeStatus);
    window.tradingJournal.mt5.getScripts({ broker: brokerName, accountNumber }).then(setScripts);
    window.tradingJournal.system.getInfo().then(setSysInfo);
    loadSyncLogs();
  }, [globalRefreshKey]);

  useEffect(() => {
    if (window.tradingJournal?.mt5?.getScripts) {
      window.tradingJournal.mt5.getScripts({ broker: brokerName, accountNumber }).then(setScripts);
    }
  }, [brokerName, accountNumber]);

  const handleSaveSettings = async () => {
    if (!window.tradingJournal) return;
    try {
      await window.tradingJournal.settings.set('currency', currency);
      await window.tradingJournal.settings.set('timezone', timezone);
      await window.tradingJournal.settings.set('auto_sync_interval', autoSyncInterval);
      await window.tradingJournal.settings.set('theme', theme);
      setSaveStatus('Settings updated successfully.');
      setTimeout(() => setSaveStatus(null), 3000);
    } catch (err: any) {
      setSaveStatus(`Failed to update settings: ${err.message}`);
    }
  };

  const handleConnectAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.tradingJournal) return;

    const cleanServer = serverName.trim();
    const cleanAccount = accountNumber.trim();
    const cleanPassword = accountPassword.trim();
    const cleanBroker = brokerName.trim() || cleanServer.split('-')[0] || 'MT5 Broker';

    if (!cleanServer) {
      setConnectMessage('✗ Server is mandatory. Please select or search for your MT5 broker server.');
      return;
    }
    if (!cleanAccount) {
      setConnectMessage('✗ MT5 Account Number / Login ID is required.');
      return;
    }
    if (!cleanPassword) {
      setConnectMessage('✗ MT5 Password is required to authenticate connection.');
      return;
    }

    setIsConnecting(true);
    setConnectMessage(null);

    try {
      let targetAccountId: string | undefined;
      let targetFundedPhaseId: string | undefined;

      if (targetWorkspace.startsWith('acc_')) {
        targetAccountId = targetWorkspace.replace('acc_', '');
      } else if (targetWorkspace.startsWith('phase_')) {
        targetFundedPhaseId = targetWorkspace.replace('phase_', '');
      }

      const res = await window.tradingJournal.mt5.verifyAndConnect({
        login: cleanAccount,
        password: cleanPassword,
        server: cleanServer,
        broker: cleanBroker,
        targetAccountId,
        targetFundedPhaseId
      });

      if (res && res.success) {
        setConnectMessage(res.message || `✓ MT5 Account #${cleanAccount} connected & verified on ${cleanServer}!`);
        setAccountPassword('');
        triggerGlobalRefresh();
        await refreshAccounts();

        // Automatically activate connected account in context
        if (res.targetAccountId && window.tradingJournal) {
          try {
            const freshAccounts = await window.tradingJournal.accounts.getPersonal();
            const target = freshAccounts.find(a => a.id === res.targetAccountId);
            if (target) {
              setSelectedTarget({ type: 'personal', accountId: target.id, account: target });
            }
          } catch (e) {
            console.error('Failed to set target account:', e);
          }
        } else if (res.targetFundedPhaseId && window.tradingJournal) {
          try {
            const freshFunded = await window.tradingJournal.funded.getAccounts();
            for (const fa of freshFunded) {
              const ph = fa.phases?.find(p => p.id === res.targetFundedPhaseId);
              if (ph) {
                setSelectedTarget({ type: 'phase', phaseId: ph.id, phase: ph, fundedAccount: fa });
                break;
              }
            }
          } catch (e) {
            console.error('Failed to set target funded phase:', e);
          }
        }

        // Seamlessly take user directly to Analytics page to view the account's statistics & trades
        setTimeout(() => {
          if (onNavigateTab) {
            onNavigateTab('analytics');
          }
        }, 1200);

        setTimeout(() => setConnectMessage(null), 6000);
      } else {
        setConnectMessage(`✗ Connection Failed: ${res?.message || 'Unknown verification error'}`);
      }
    } catch (err: any) {
      setConnectMessage(`✗ Authentication Failed: ${err.message || 'Credentials / Server mismatch'}`);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleImportMT5File = async () => {
    if (!window.tradingJournal?.mt5?.importFile) return;
    setIsImportingFile(true);
    setImportResultMessage(null);

    try {
      let targetAccountId: string | undefined;
      let targetFundedPhaseId: string | undefined;

      if (targetWorkspace.startsWith('acc_')) {
        targetAccountId = targetWorkspace.replace('acc_', '');
      } else if (targetWorkspace.startsWith('phase_')) {
        targetFundedPhaseId = targetWorkspace.replace('phase_', '');
      }

      const res = await window.tradingJournal.mt5.importFile({
        targetAccountId,
        targetFundedPhaseId
      });

      if (res && !res.canceled && res.success) {
        setImportResultMessage(`✓ Successfully imported ${res.imported} trades into journal (${res.skipped} duplicates skipped)!`);
        triggerGlobalRefresh();
      } else if (res && !res.canceled && !res.success) {
        setImportResultMessage('✗ Failed to import trades. Please ensure the file is an MT5 History Report.');
      }
    } catch (err: any) {
      setImportResultMessage(`✗ Import failed: ${err.message}`);
    } finally {
      setIsImportingFile(false);
    }
  };

  const handleTestBridge = async () => {
    if (!window.tradingJournal?.mt5?.testBridge) return;
    setBridgeTestStatus({ testing: true, result: null });
    try {
      const res = await window.tradingJournal.mt5.testBridge();
      setBridgeTestStatus({ testing: false, result: res });
    } catch (err: any) {
      setBridgeTestStatus({ testing: false, result: { success: false, message: err.message } });
    }
  };

  const handleDeleteConnection = async (id: string) => {
    if (confirm('Delete this MT5 connection profile? (Trades in your journal will be preserved)')) {
      await window.tradingJournal.mt5.deleteConnection(id);
      triggerGlobalRefresh();
    }
  };

  const handleDisconnectConnection = async (id: string) => {
    if (confirm('Disconnect this MT5 account? Auto-sync will be paused.')) {
      await window.tradingJournal.mt5.updateConnection(id, { status: 'DISCONNECTED', auto_sync_enabled: 0 });
      triggerGlobalRefresh();
    }
  };

  const handleReconnectConnection = async (c: MT5Connection) => {
    await window.tradingJournal.mt5.updateConnection(c.id, { status: 'CONNECTED', auto_sync_enabled: 1 });
    await syncNow(c.id);
    triggerGlobalRefresh();
  };

  const handleClearLogs = async () => {
    if (confirm('Clear all MT5 synchronization audit logs?')) {
      await window.tradingJournal.mt5.clearSyncLogs();
      await loadSyncLogs();
    }
  };

  const handleCopy = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopiedScript(type);
    setTimeout(() => setCopiedScript(null), 2500);
  };

  const handleDownloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = async () => {
    if (!window.tradingJournal) return;
    if (confirm('Importing a backup will restore the database and screenshots. Continue?')) {
      const res = await window.tradingJournal.backup.import();
      if (!res.canceled && res.success) {
        alert(res.message);
        triggerGlobalRefresh();
      }
    }
  };

  const handleExportCsv = async (type: 'trades' | 'journal') => {
    if (!window.tradingJournal) return;
    const res = await window.tradingJournal.export.csv(type);
    if (!res.canceled && res.success) {
      alert(`Exported ${res.rowsCount} rows to CSV successfully!`);
    }
  };

  return (
    <div className="page-body">
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.02em' }}>Application Settings & MT5 Integration</h1>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
          Connect real MetaTrader 5 accounts, import history reports, and manage database backups.
        </p>
      </div>

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '22px' }}>
        {[
          { id: 'mt5', label: 'MetaTrader 5 (MT5) Live Connect', icon: RefreshCw },
          { id: 'general', label: 'General & Appearance', icon: SettingsIcon },
          { id: 'backup', label: 'Backup & CSV Export', icon: Database },
          { id: 'about', label: 'About & System Security', icon: Info },
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`btn ${isActive ? 'btn-primary' : 'btn-secondary'}`}
              style={{ fontSize: '13px', padding: '8px 16px' }}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab: MT5 Connections */}
      {activeTab === 'mt5' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '1000px' }}>
          
          {/* 1-Click MT5 Instant History Import Banner */}
          <div className="card" style={{ 
            padding: '20px 24px', 
            background: 'linear-gradient(135deg, var(--bg-card) 0%, var(--bg-card-alt) 100%)', 
            border: '1px solid var(--accent-primary)',
            boxShadow: '0 0 20px var(--accent-glow)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '12px',
                  background: 'var(--accent-primary-subtle)',
                  border: '1px solid var(--border-hover)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-primary)',
                  flexShrink: 0
                }}>
                  <FileSpreadsheet size={24} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h2 style={{ fontSize: '17px', fontWeight: 800, margin: 0 }}>Instant MT5 Report & History Import</h2>
                    <span className="badge badge-profit" style={{ fontSize: '10px' }}>1-Click Guaranteed</span>
                  </div>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px', margin: 0 }}>
                    In MT5: Right-click <strong>Trade / History</strong> tab → <strong>Report</strong> → <strong>HTML</strong> or <strong>CSV</strong>. Then click below to import!
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                  onClick={handleImportMT5File}
                  disabled={isImportingFile}
                  className="btn btn-primary"
                  style={{ padding: '9px 18px', fontSize: '13px', gap: '8px' }}
                >
                  <FolderOpen size={16} />
                  <span>{isImportingFile ? 'Parsing Report...' : 'Import MT5 Report (HTML / CSV)'}</span>
                </button>
              </div>
            </div>

            {importResultMessage && (
              <div style={{ 
                marginTop: '14px',
                padding: '10px 14px', 
                borderRadius: 'var(--radius-md)', 
                fontSize: '12px', 
                fontWeight: 700,
                background: importResultMessage.startsWith('✓') ? 'var(--profit-subtle)' : 'var(--loss-subtle)',
                color: importResultMessage.startsWith('✓') ? 'var(--profit)' : 'var(--loss)',
                border: `1px solid ${importResultMessage.startsWith('✓') ? 'var(--profit)' : 'var(--loss)'}`
              }}>
                {importResultMessage}
              </div>
            )}
          </div>

          {/* Top Status & Connect Form Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '20px' }}>
            {/* Direct Connect Form */}
            <div className="card" style={{ padding: '22px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: 'var(--accent-primary-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-primary)'
                }}>
                  <RefreshCw size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: '16px', fontWeight: 800 }}>Connect MT5 Account Profile</h2>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    Register broker name & account ID to link incoming trades automatically
                  </span>
                </div>
              </div>

              <form onSubmit={handleConnectAccount} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {/* Searchable MT5 Server (Mandatory) */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Server size={13} color="var(--accent-primary)" />
                      <span>MT5 Server</span>
                      <strong style={{ color: 'var(--loss)' }}>* (Mandatory)</strong>
                    </span>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Search from 50+ broker servers</span>
                  </label>
                  <ServerDropdown
                    value={serverName}
                    onChange={(srv, brk) => {
                      setServerName(srv);
                      if (brk && brk !== 'Custom' && brk !== 'Local MT5 Terminal') {
                        setBrokerName(brk);
                      }
                    }}
                    placeholder="Search MT5 Server (e.g. FTMO-Server2, ICMarketsSC-Live01, Exness-MT5Real)..."
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: '12px' }}>
                  {/* Account Login ID */}
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Key size={13} color="var(--accent-primary)" />
                      <span>MT5 Login ID / Account # *</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 10928472"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      className="input mono"
                    />
                  </div>

                  {/* Account Password */}
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Lock size={13} color="var(--accent-primary)" />
                      <span>MT5 Password *</span>
                    </label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="MT5 Account Password"
                        value={accountPassword}
                        onChange={(e) => setAccountPassword(e.target.value)}
                        className="input"
                        style={{ paddingRight: '36px' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        style={{
                          position: 'absolute',
                          right: '10px',
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--text-muted)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          padding: 0
                        }}
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Broker Name Presets */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Sparkles size={13} color="var(--accent-primary)" /> Broker / Prop Firm Name *
                  </label>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '2px' }}>
                    {['FTMO', 'Funding Pips', 'FundedNext', 'IC Markets', 'Pepperstone', 'Exness', 'Apex'].map(b => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setBrokerName(b)}
                        className={`btn ${brokerName === b ? 'btn-primary' : 'btn-secondary'}`}
                        style={{ fontSize: '11px', padding: '3px 8px' }}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="e.g. FTMO, IC Markets, Exness"
                    value={brokerName}
                    onChange={(e) => setBrokerName(e.target.value)}
                    className="input"
                  />
                </div>

                {/* Target Journal Workspace Link */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Link Trades to Journal Workspace</label>
                  <select 
                    value={targetWorkspace} 
                    onChange={(e) => setTargetWorkspace(e.target.value)} 
                    className="select"
                  >
                    <option value="auto">Auto-Detect / Create Matching Workspace</option>
                    <optgroup label="Personal Accounts">
                      {personalAccounts.map(pa => (
                        <option key={pa.id} value={`acc_${pa.id}`}>{pa.name} ({pa.broker || 'Personal'})</option>
                      ))}
                    </optgroup>
                    <optgroup label="Funded Prop Evaluation Phases">
                      {fundedAccounts.flatMap(fa => (fa.phases || []).map(ph => {
                        const isFail = isPropFailed(ph.status, ph.is_rule_breached) || isPropFailed(fa.status);
                        return (
                          <option key={ph.id} value={`phase_${ph.id}`}>
                            {fa.name} · {ph.name} {isFail ? '[FAILED]' : ''}
                          </option>
                        );
                      }))}
                    </optgroup>
                  </select>
                </div>

                {connectMessage && (
                  <div style={{ 
                    padding: '10px 14px', 
                    borderRadius: 'var(--radius-md)', 
                    fontSize: '12px', 
                    fontWeight: 700,
                    background: connectMessage.startsWith('✓') ? 'var(--profit-subtle)' : 'var(--loss-subtle)',
                    color: connectMessage.startsWith('✓') ? 'var(--profit)' : 'var(--loss)',
                    border: `1px solid ${connectMessage.startsWith('✓') ? 'var(--profit)' : 'var(--loss)'}`
                  }}>
                    {connectMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isConnecting || !serverName.trim() || !accountNumber.trim() || !accountPassword.trim()}
                  className="btn btn-primary"
                  style={{ padding: '10px 20px', marginTop: '4px', gap: '8px', justifyContent: 'center' }}
                >
                  <ShieldCheck size={16} />
                  <span>{isConnecting ? 'Authenticating with MT5...' : 'Authenticate & Connect MT5 Account'}</span>
                </button>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center' }}>
                  🔒 Strict Verification: Login ID, Password, and Server must authenticate successfully with MT5.
                </div>
              </form>
            </div>

            {/* Bridge Status & Diagnostic Tool */}
            <div className="card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                  <h3 style={{ fontSize: '13px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em' }}>
                    Local Bridge Health
                  </h3>
                  <span className="badge badge-profit" style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px' }}>
                    <Activity size={12} />
                    <span>PORT {bridgeStatus.port || 8189} ACTIVE</span>
                  </span>
                </div>

                <div style={{ background: 'var(--bg-input)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '14px', marginBottom: '16px' }}>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Local Bridge Endpoint:</div>
                  <div className="mono" style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent-primary)' }}>
                    http://127.0.0.1:{bridgeStatus.port || 8189}/api/v1/trades
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
                    ✓ Encrypted desktop bridge | Zero cloud latency | 100% private
                  </div>
                </div>

                {bridgeTestStatus.result && (
                  <div style={{
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '11px',
                    fontWeight: 700,
                    marginBottom: '14px',
                    background: bridgeTestStatus.result.success ? 'var(--profit-subtle)' : 'var(--loss-subtle)',
                    color: bridgeTestStatus.result.success ? 'var(--profit)' : 'var(--loss)'
                  }}>
                    {bridgeTestStatus.result.success ? `✓ ${bridgeTestStatus.result.message}` : `✗ ${bridgeTestStatus.result.message}`}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '16px' }}>
                <button 
                  onClick={handleTestBridge} 
                  disabled={bridgeTestStatus.testing} 
                  className="btn btn-secondary" 
                  style={{ width: '100%', padding: '8px 14px', fontSize: '12px', gap: '6px' }}
                >
                  <Zap size={14} color="var(--accent-primary)" />
                  <span>{bridgeTestStatus.testing ? 'Testing Bridge...' : 'Test Bridge Health (Ping)'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Active MT5 Connectors Table */}
          <div className="card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em' }}>
                Configured MT5 Accounts ({connections.length})
              </h3>
            </div>

            {connections.length > 0 ? (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Account / Broker</th>
                      <th>Account ID</th>
                      <th>Server</th>
                      <th>Status</th>
                      <th>Last Sync Record</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {connections.map(c => (
                      <tr key={c.id}>
                        <td style={{ fontWeight: 800, color: 'var(--text-primary)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span>{c.name}</span>
                            {c.broker && <span className="badge badge-neutral" style={{ fontSize: '10px' }}>{c.broker}</span>}
                          </div>
                        </td>
                        <td className="mono" style={{ fontWeight: 600 }}>{c.account_number || 'Auto-matched'}</td>
                        <td>
                          {c.server ? (
                            <span className="badge badge-blue mono" style={{ fontSize: '11px' }}>
                              {c.server}
                            </span>
                          ) : (
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Default</span>
                          )}
                        </td>
                        <td>
                          <span className={`badge ${c.status === 'CONNECTED' ? 'badge-profit' : c.status === 'SYNCING' ? 'badge-blue' : 'badge-amber'}`}>
                            {c.status}
                          </span>
                        </td>
                        <td style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                          {c.last_sync_result || 'Ready to stream'}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                            <button
                              onClick={() => syncNow(c.id)}
                              disabled={isSyncing}
                              className="btn btn-ghost"
                              style={{ padding: '5px 8px', color: 'var(--accent-primary)' }}
                              title="Sync Trades Now"
                            >
                              <RefreshCw size={13} className={isSyncing ? 'spin' : ''} />
                            </button>
                            {c.status === 'CONNECTED' ? (
                              <button
                                onClick={() => handleDisconnectConnection(c.id)}
                                className="btn btn-ghost"
                                style={{ padding: '5px 8px', color: 'var(--loss)' }}
                                title="Disconnect Account"
                              >
                                <PowerOff size={13} />
                              </button>
                            ) : (
                              <button
                                onClick={() => handleReconnectConnection(c)}
                                className="btn btn-ghost"
                                style={{ padding: '5px 8px', color: 'var(--profit)' }}
                                title="Reconnect Account"
                              >
                                <Power size={13} />
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteConnection(c.id)}
                              className="btn btn-ghost"
                              style={{ padding: '5px 8px', color: 'var(--text-muted)' }}
                              title="Delete Profile"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '24px 16px', color: 'var(--text-muted)', fontSize: '13px' }}>
                No MT5 account profiles registered yet. Use the form above to pair your Broker, Server, and Account Number.
              </div>
            )}
          </div>

          {/* MT5 Synchronization Logs & Audit Trail */}
          <div className="card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ fontSize: '14px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <History size={16} color="var(--accent-primary)" />
                  <span>Synchronization Audit History & Logs ({syncLogs.length})</span>
                </h3>
                <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Real-time audit records showing fetched trades, imports, duplicates skipped, and errors per account.
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={loadSyncLogs}
                  disabled={isLoadingLogs}
                  className="btn btn-secondary"
                  style={{ fontSize: '11px', padding: '4px 10px', gap: '5px' }}
                >
                  <RefreshCw size={12} className={isLoadingLogs ? 'spin' : ''} />
                  <span>Refresh Logs</span>
                </button>
                {syncLogs.length > 0 && (
                  <button
                    onClick={handleClearLogs}
                    className="btn btn-ghost"
                    style={{ fontSize: '11px', padding: '4px 10px', color: 'var(--loss)', gap: '5px' }}
                  >
                    <Trash2 size={12} />
                    <span>Clear Audit Trail</span>
                  </button>
                )}
              </div>
            </div>

            {syncLogs.length > 0 ? (
              <div className="table-container" style={{ maxHeight: '360px', overflowY: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Account / Server</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Fetched</th>
                      <th style={{ textAlign: 'right' }}>Imported</th>
                      <th style={{ textAlign: 'right' }}>Duplicates Skipped</th>
                      <th style={{ textAlign: 'right' }}>Duration</th>
                      <th>Details / Errors</th>
                    </tr>
                  </thead>
                  <tbody>
                    {syncLogs.map(log => (
                      <tr key={log.id}>
                        <td className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {log.timestamp ? new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' ' + new Date(log.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' }) : '—'}
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontWeight: 700, fontSize: '12px', color: 'var(--text-primary)' }}>
                              {log.account_name || 'MT5 Account'}
                            </span>
                            <span className="mono" style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                              {log.account_number ? `#${log.account_number}` : ''} {log.server ? `(${log.server})` : ''}
                            </span>
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${log.status === 'SUCCESS' ? 'badge-profit' : 'badge-loss'}`} style={{ fontSize: '10px', padding: '2px 6px' }}>
                            {log.status}
                          </span>
                        </td>
                        <td className="mono" style={{ textAlign: 'right', fontWeight: 600, fontSize: '12px' }}>
                          {log.trades_fetched || (log.trades_imported + log.duplicates_skipped)}
                        </td>
                        <td className="mono" style={{ textAlign: 'right', fontWeight: 700, color: log.trades_imported > 0 ? 'var(--profit)' : 'var(--text-secondary)', fontSize: '12px' }}>
                          {log.trades_imported > 0 ? `+${log.trades_imported}` : '0'}
                        </td>
                        <td className="mono" style={{ textAlign: 'right', color: 'var(--text-muted)', fontSize: '12px' }}>
                          {log.duplicates_skipped}
                        </td>
                        <td className="mono" style={{ textAlign: 'right', fontSize: '11px', color: 'var(--text-muted)' }}>
                          {log.duration_ms ? `${log.duration_ms}ms` : '<10ms'}
                        </td>
                        <td style={{ fontSize: '11px', color: log.error_message ? 'var(--loss)' : 'var(--text-secondary)', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {log.error_message || (log.trades_imported > 0 ? `Synced ${log.trades_imported} trade(s) successfully` : 'No new trades (Up to date)')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '20px 16px', color: 'var(--text-muted)', fontSize: '12px' }}>
                No sync audit events recorded yet. Perform an MT5 sync or authenticate an account to generate logs.
              </div>
            )}
          </div>

          {/* Interactive How to Connect MT5 Guide */}
          <div className="card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 800 }}>Choose Your Preferred MT5 Connection Method</h3>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Select the method that fits your trading workflow best:
                </p>
              </div>
            </div>

            {/* Guide Tabs */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '18px' }}>
              <button
                onClick={() => setActiveGuideTab('import')}
                className={`btn ${activeGuideTab === 'import' ? 'btn-primary' : 'btn-secondary'}`}
                style={{ fontSize: '12px', padding: '6px 14px' }}
              >
                <FileSpreadsheet size={14} />
                <span>1. Report Import (Instant & Guaranteed)</span>
              </button>
              <button
                onClick={() => setActiveGuideTab('ea')}
                className={`btn ${activeGuideTab === 'ea' ? 'btn-primary' : 'btn-secondary'}`}
                style={{ fontSize: '12px', padding: '6px 14px' }}
              >
                <Code2 size={14} />
                <span>2. MQL5 Live EA (Zero Latency)</span>
              </button>
              <button
                onClick={() => setActiveGuideTab('python')}
                className={`btn ${activeGuideTab === 'python' ? 'btn-primary' : 'btn-secondary'}`}
                style={{ fontSize: '12px', padding: '6px 14px' }}
              >
                <Terminal size={14} />
                <span>3. Python Live Poller</span>
              </button>
            </div>

            {/* Guide Tab 1: Instant Report Import */}
            {activeGuideTab === 'import' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', background: 'var(--bg-input)', padding: '18px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
                  How to export your history in MetaTrader 5:
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                  <div>1. Open your <strong>MetaTrader 5</strong> terminal.</div>
                  <div>2. At the bottom, click on the <strong>History</strong> tab (or Trade tab).</div>
                  <div>3. <strong>Right-click</strong> anywhere in the history list → Select <strong>Report</strong> → Choose <strong>HTML</strong> (or CSV).</div>
                  <div>4. Save the file on your computer.</div>
                  <div>5. Click the button below to import all your closed trades immediately!</div>
                </div>

                <div style={{ marginTop: '8px' }}>
                  <button
                    onClick={handleImportMT5File}
                    disabled={isImportingFile}
                    className="btn btn-primary"
                    style={{ padding: '8px 18px', fontSize: '13px', gap: '6px' }}
                  >
                    <FolderOpen size={15} />
                    <span>Select & Import MT5 Report File</span>
                  </button>
                </div>
              </div>
            )}

            {/* Guide Tab 2: MQL5 EA */}
            {activeGuideTab === 'ea' && scripts && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ background: 'var(--bg-input)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '13px', fontWeight: 800, marginBottom: '8px', color: 'var(--text-primary)' }}>
                    Steps to run the Live Bridge EA in MT5:
                  </div>
                  <ol style={{ margin: 0, paddingLeft: '20px', fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <li>Click <strong>Download EA File</strong> below to save <code>SidsTradingJournalConnector.mq5</code>.</li>
                    <li>In MT5, click <strong>File</strong> → <strong>Open Data Folder</strong> → Navigate to <code>MQL5\Experts\</code> and paste the file there.</li>
                    <li>In MT5, go to <strong>Tools</strong> → <strong>Options</strong> → <strong>Expert Advisors</strong> → Check <strong>Allow WebRequest for listed URL</strong> → Add <code>{scripts.bridgeUrl}</code>.</li>
                    <li>In MT5 Navigator panel, right-click <strong>Expert Advisors</strong> → <strong>Refresh</strong>, compile if needed or drag <strong>SidsTradingJournalConnector</strong> to any open chart!</li>
                  </ol>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    onClick={() => handleDownloadFile(scripts.mql5Script, 'SidsTradingJournalConnector.mq5', 'text/plain')}
                    className="btn btn-primary"
                    style={{ fontSize: '12px', padding: '8px 16px', gap: '6px' }}
                  >
                    <Download size={14} />
                    <span>Download SidsTradingJournalConnector.mq5</span>
                  </button>
                  <button
                    onClick={() => handleCopy(scripts.mql5Script, 'ea')}
                    className="btn btn-secondary"
                    style={{ fontSize: '12px', padding: '8px 14px', gap: '6px' }}
                  >
                    {copiedScript === 'ea' ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedScript === 'ea' ? 'Copied Code' : 'Copy MQL5 Source'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Guide Tab 3: Python Script */}
            {activeGuideTab === 'python' && scripts && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ background: 'var(--bg-input)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '13px', fontWeight: 800, marginBottom: '8px', color: 'var(--text-primary)' }}>
                    Steps to run the Python Synchronizer:
                  </div>
                  <ol style={{ margin: 0, paddingLeft: '20px', fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <li>Ensure Python is installed with: <code>pip install MetaTrader5 requests</code></li>
                    <li>Click <strong>Download mt5_sync.py</strong> below.</li>
                    <li>Run <code>python mt5_sync.py</code>. It will automatically connect to your open MT5 and stream trades into Sid's Journal in real-time!</li>
                  </ol>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    onClick={() => handleDownloadFile(scripts.pythonScript, 'mt5_sync.py', 'text/x-python')}
                    className="btn btn-primary"
                    style={{ fontSize: '12px', padding: '8px 16px', gap: '6px' }}
                  >
                    <Download size={14} />
                    <span>Download mt5_sync.py</span>
                  </button>
                  <button
                    onClick={() => handleCopy(scripts.pythonScript, 'python')}
                    className="btn btn-secondary"
                    style={{ fontSize: '12px', padding: '8px 14px', gap: '6px' }}
                  >
                    {copiedScript === 'python' ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedScript === 'python' ? 'Copied Code' : 'Copy Python Source'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: General Settings */}
      {activeTab === 'general' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '650px' }}>
          <div className="card" style={{ padding: '22px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 800, marginBottom: '16px' }}>Appearance & Theme</h3>
            <div style={{ display: 'flex', gap: '10px' }}>
              {[
                { id: 'dark', label: 'Dark Mode', icon: Moon },
                { id: 'light', label: 'Light Mode', icon: Sun },
                { id: 'system', label: 'System Default', icon: Laptop },
              ].map(t => {
                const Icon = t.icon;
                const isSelected = theme === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setTheme(t.id as Theme)}
                    className={`btn ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ flex: 1, padding: '10px', fontSize: '13px', justifyContent: 'center' }}
                  >
                    <Icon size={16} />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card" style={{ padding: '22px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 800, marginBottom: '16px' }}>Regional & Currency Defaults</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Default Base Currency</label>
                <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="select">
                  <option value="USD">USD ($ - US Dollar)</option>
                  <option value="EUR">EUR (€ - Euro)</option>
                  <option value="GBP">GBP (£ - British Pound)</option>
                  <option value="AUD">AUD (A$ - Australian Dollar)</option>
                  <option value="CAD">CAD (C$ - Canadian Dollar)</option>
                  <option value="INR">INR (₹ - Indian Rupee)</option>
                  <option value="JPY">JPY (¥ - Japanese Yen)</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Display Timezone</label>
                <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className="select">
                  <option value="UTC">UTC (Coordinated Universal Time)</option>
                  <option value="America/New_York">New York (EST/EDT)</option>
                  <option value="Europe/London">London (GMT/BST)</option>
                  <option value="Asia/Dubai">Dubai (GST)</option>
                  <option value="Asia/Kolkata">India (IST)</option>
                  <option value="Asia/Tokyo">Tokyo (JST)</option>
                  <option value="Australia/Sydney">Sydney (AEST/AEDT)</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Auto-Sync Interval (Minutes)</label>
                <select value={autoSyncInterval} onChange={(e) => setAutoSyncInterval(e.target.value)} className="select">
                  <option value="1">Every 1 minute (Fast)</option>
                  <option value="5">Every 5 minutes (Recommended)</option>
                  <option value="15">Every 15 minutes</option>
                  <option value="60">Every 1 hour</option>
                </select>
              </div>

              {saveStatus && (
                <div style={{ color: 'var(--profit)', fontSize: '12px', fontWeight: 700 }}>
                  {saveStatus}
                </div>
              )}

              <button onClick={handleSaveSettings} className="btn btn-primary" style={{ marginTop: '8px', padding: '9px 18px' }}>
                <Check size={14} />
                <span>Save Preferences</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Backup & CSV Export */}
      {activeTab === 'backup' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '700px' }}>
          <div className="card" style={{ padding: '22px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 800, marginBottom: '6px' }}>Encrypted SQLite Database Backup</h3>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Create offline compressed backup archives (.zip) including SQLite tables, chart screenshots, strategy rules, and journal notes.
            </p>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button 
                onClick={async () => {
                  const res = await window.tradingJournal.backup.export();
                  if (!res.canceled && res.path) alert(`Backup saved to: ${res.path}`);
                }} 
                className="btn btn-primary" 
                style={{ padding: '9px 18px', fontSize: '13px' }}
              >
                <Download size={15} />
                <span>Create & Export Backup</span>
              </button>

              <button onClick={handleImportBackup} className="btn btn-secondary" style={{ padding: '9px 18px', fontSize: '13px' }}>
                <Upload size={15} />
                <span>Restore Backup Archive</span>
              </button>
            </div>
          </div>

          <div className="card" style={{ padding: '22px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 800, marginBottom: '6px' }}>CSV / Excel Spreadsheet Export</h3>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Export clean CSV tables for external spreadsheet modeling, taxes, or backtesting.
            </p>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => handleExportCsv('trades')} className="btn btn-secondary" style={{ padding: '9px 16px', fontSize: '13px' }}>
                <FileText size={15} />
                <span>Export Trades CSV</span>
              </button>
              <button onClick={() => handleExportCsv('journal')} className="btn btn-secondary" style={{ padding: '9px 16px', fontSize: '13px' }}>
                <FileText size={15} />
                <span>Export Journal Reviews CSV</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab: About & System */}
      {activeTab === 'about' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '700px' }}>
          <div className="card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'var(--accent-primary-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)' }}>
                <ShieldCheck size={22} />
              </div>
              <div>
                <h3 style={{ fontSize: '17px', fontWeight: 800, margin: 0 }}>Sid's Trading Journal</h3>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Version 1.0.0 (Desktop Edition)</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px', background: 'var(--bg-input)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Platform:</span>
                <span className="mono">{sysInfo?.platform || 'Windows'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Electron Version:</span>
                <span className="mono">{sysInfo?.electronVersion || '34.3.0'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Node.js:</span>
                <span className="mono">{sysInfo?.nodeVersion || '20.18.3'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Database Engine:</span>
                <span className="mono">SQLite 3 (WAL Mode, Local Disk)</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
