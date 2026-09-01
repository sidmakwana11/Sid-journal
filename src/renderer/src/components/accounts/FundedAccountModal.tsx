import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { FundedAccount, MT5Connection, PropAccountStatus } from '../../types';
import { PROP_STATUS_OPTIONS, normalizePropStatus } from '../../utils/propStatus';
import { ServerDropdown } from '../common/ServerDropdown';
import { 
  Shield, 
  Sparkles, 
  CheckCircle2, 
  Server, 
  Key, 
  Eye, 
  EyeOff, 
  RefreshCw, 
  Link2, 
  Unlink, 
  Zap, 
  Check, 
  AlertCircle,
  Download
} from 'lucide-react';

interface FundedAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  account: FundedAccount | null;
  onSaved: () => void;
}

export const FundedAccountModal: React.FC<FundedAccountModalProps> = ({
  isOpen,
  onClose,
  account,
  onSaved
}) => {
  const [name, setName] = useState('');
  const [propFirmName, setPropFirmName] = useState('FTMO');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountSize, setAccountSize] = useState('100000');
  const [currency, setCurrency] = useState('USD');
  const [status, setStatus] = useState<PropAccountStatus>('evaluation');
  const [mt5ConnectionId, setMt5ConnectionId] = useState('');
  const [notes, setNotes] = useState('');

  // Initial Phase 1 presets (when creating new)
  const [profitTargetPercent, setProfitTargetPercent] = useState('10');
  const [maxDailyLossPercent, setMaxDailyLossPercent] = useState('5');
  const [maxOverallLossPercent, setMaxOverallLossPercent] = useState('10');
  const [minTradingDays, setMinTradingDays] = useState('4');

  // MT5 Live Connection States
  const [connections, setConnections] = useState<MT5Connection[]>([]);
  const [mt5Mode, setMt5Mode] = useState<'existing' | 'new_live' | 'manual'>('existing');
  
  // Direct MT5 Connect States
  const [newMt5Server, setNewMt5Server] = useState('FTMO-Server');
  const [newMt5Login, setNewMt5Login] = useState('');
  const [newMt5Password, setNewMt5Password] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isVerifyingMT5, setIsVerifyingMT5] = useState(false);
  const [mt5StatusMessage, setMt5StatusMessage] = useState<{ type: 'success' | 'error'; text: string; details?: any } | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load MT5 Connections
  const loadConnections = async () => {
    if (window.tradingJournal?.mt5?.getConnections) {
      try {
        const conns = await window.tradingJournal.mt5.getConnections();
        setConnections(conns || []);
        return conns;
      } catch (err) {
        console.error('Failed to load MT5 connections:', err);
      }
    }
    return [];
  };

  useEffect(() => {
    if (isOpen) {
      setMt5StatusMessage(null);
      loadConnections().then((conns) => {
        if (!account && conns && conns.length > 0) {
          setMt5Mode('existing');
        } else if (!account) {
          setMt5Mode('new_live');
        }
      });
    }

    if (account) {
      setName(account.name);
      setPropFirmName(account.prop_firm_name || '');
      setAccountNumber(account.account_number || '');
      setAccountSize(String(account.account_size || 100000));
      setCurrency(account.currency || 'USD');
      setStatus((account.status as any) || 'evaluation');
      setMt5ConnectionId(account.mt5_connection_id || '');
      setNotes(account.notes || '');
      setMt5Mode(account.mt5_connection_id ? 'existing' : 'manual');
    } else {
      setName('FTMO $100K');
      setPropFirmName('FTMO');
      setAccountNumber('');
      setAccountSize('100000');
      setCurrency('USD');
      setStatus('evaluation');
      setMt5ConnectionId('');
      setProfitTargetPercent('10');
      setMaxDailyLossPercent('5');
      setMaxOverallLossPercent('10');
      setMinTradingDays('4');
      setNotes('');
      setNewMt5Server('FTMO-Server');
      setNewMt5Login('');
      setNewMt5Password('');
    }
  }, [account, isOpen]);

  // Prop firm challenge rule presets
  const applyPropFirmRules = (firm: string, size?: string) => {
    const cleanFirm = firm.trim();
    setPropFirmName(cleanFirm);
    const sz = size || accountSize || '100000';
    const szNum = parseInt(sz, 10);
    const szLabel = !isNaN(szNum) && szNum >= 1000 ? `${szNum / 1000}K` : sz;

    if (!account) {
      setName(`${cleanFirm} $${szLabel}`);
      const lower = cleanFirm.toLowerCase();
      if (lower.includes('ftmo')) {
        setProfitTargetPercent('10');
        setMaxDailyLossPercent('5');
        setMaxOverallLossPercent('10');
        setMinTradingDays('4');
      } else if (lower.includes('funding pips') || lower.includes('fundingpips')) {
        setProfitTargetPercent('8');
        setMaxDailyLossPercent('5');
        setMaxOverallLossPercent('10');
        setMinTradingDays('0');
      } else if (lower.includes('fundednext') || lower.includes('growthnext')) {
        setProfitTargetPercent('8');
        setMaxDailyLossPercent('5');
        setMaxOverallLossPercent('10');
        setMinTradingDays('5');
      } else if (lower.includes('apex')) {
        setProfitTargetPercent('6');
        setMaxDailyLossPercent('0');
        setMaxOverallLossPercent('5');
        setMinTradingDays('1');
      } else if (lower.includes('5ers') || lower.includes('the5ers')) {
        setProfitTargetPercent('8');
        setMaxDailyLossPercent('5');
        setMaxOverallLossPercent('10');
        setMinTradingDays('3');
      } else if (lower.includes('mff') || lower.includes('myfundedfx')) {
        setProfitTargetPercent('8');
        setMaxDailyLossPercent('5');
        setMaxOverallLossPercent('8');
        setMinTradingDays('0');
      }
    }
  };

  // Helper to detect prop firm from server or broker name
  const detectPropFirmName = (serverOrBroker: string): string => {
    const s = serverOrBroker.toLowerCase();
    if (s.includes('ftmo')) return 'FTMO';
    if (s.includes('fundingpips') || s.includes('funding pips')) return 'Funding Pips';
    if (s.includes('fundednext') || s.includes('growthnext')) return 'FundedNext';
    if (s.includes('apex')) return 'Apex Trader Funding';
    if (s.includes('the5ers') || s.includes('5ers')) return 'The5ers';
    if (s.includes('myfundedfx') || s.includes('mff')) return 'MyFundedFX';
    if (s.includes('alpha capital') || s.includes('alphacapital')) return 'Alpha Capital';
    if (s.includes('e8')) return 'E8 Funding';
    if (s.includes('true forex') || s.includes('trueforex')) return 'True Forex Funds';
    if (s.includes('ic markets') || s.includes('icmarkets')) return 'IC Markets';
    if (s.includes('pepperstone')) return 'Pepperstone';
    if (s.includes('exness')) return 'Exness';
    return serverOrBroker.split('-')[0] || 'Prop Firm';
  };

  // Select and auto-fill details from an existing MT5 connection
  const handleSelectExistingConnection = (connId: string) => {
    setMt5ConnectionId(connId);
    setMt5StatusMessage(null);

    if (!connId) return;

    const conn = connections.find((c) => c.id === connId);
    if (conn) {
      const firm = detectPropFirmName(conn.broker || conn.server || conn.name);
      const accNum = conn.account_number || '';
      
      if (accNum) setAccountNumber(accNum);
      if (firm) applyPropFirmRules(firm);

      const szNum = parseInt(accountSize || '100000', 10);
      const szLabel = !isNaN(szNum) && szNum >= 1000 ? `${szNum / 1000}K` : accountSize;
      setName(`${firm} $${szLabel} #${accNum || 'Live'}`);

      setMt5StatusMessage({
        type: 'success',
        text: `Linked MT5 Connection: ${conn.name} (${conn.server || 'Direct Bridge'})`
      });
    }
  };

  // Explicitly fetch and sync details from the active MT5 bridge/connection
  const handleFetchConnectionDetails = async () => {
    if (!mt5ConnectionId) {
      alert('Please select an MT5 connection first.');
      return;
    }

    const conn = connections.find((c) => c.id === mt5ConnectionId);
    if (!conn) return;

    setIsVerifyingMT5(true);
    setMt5StatusMessage(null);

    try {
      // 1. If connection has account_number and server, fetch verification/details
      if (conn.account_number && conn.server && window.tradingJournal?.mt5?.verifyAndConnect) {
        const res = await window.tradingJournal.mt5.verifyAndConnect({
          login: conn.account_number,
          password: '',
          server: conn.server,
          broker: conn.broker,
          targetFundedAccountId: account?.id,
          isFunded: true
        });

        if (res?.accountInfo) {
          const info = res.accountInfo;
          const detectedFirm = detectPropFirmName(info.broker || conn.broker || conn.server || 'Prop Firm');
          const bal = Math.round(Number(info.balance) || 100000);
          
          setPropFirmName(detectedFirm);
          setAccountNumber(String(info.account_number || conn.account_number));
          setAccountSize(String(bal));
          if (info.currency) setCurrency(info.currency);
          
          const szLabel = bal >= 1000 ? `${bal / 1000}K` : String(bal);
          setName(`${detectedFirm} $${szLabel} #${info.account_number || conn.account_number}`);
          applyPropFirmRules(detectedFirm, String(bal));

          setMt5StatusMessage({
            type: 'success',
            text: `✓ MT5 Details Synced: ${conn.server} (Balance: $${bal.toLocaleString()} ${info.currency || 'USD'}, Login: #${info.account_number})`
          });
          return;
        }
      }

      // 2. Fallback to MT5 status
      if (window.tradingJournal?.mt5?.getStatus) {
        const status = await window.tradingJournal.mt5.getStatus();
        if (status?.connectedAccount) {
          const firm = detectPropFirmName(status.connectedBroker || status.connectedServer || conn.broker || 'Prop Firm');
          setPropFirmName(firm);
          setAccountNumber(status.connectedAccount);
          setName(`${firm} $${parseInt(accountSize, 10) / 1000}K #${status.connectedAccount}`);
          applyPropFirmRules(firm);

          setMt5StatusMessage({
            type: 'success',
            text: `✓ MT5 Bridge Active: #${status.connectedAccount} on ${status.connectedServer || 'Bridge'}`
          });
          return;
        }
      }

      // Default apply from connection profile
      const firm = detectPropFirmName(conn.broker || conn.server || conn.name);
      if (conn.account_number) setAccountNumber(conn.account_number);
      applyPropFirmRules(firm);
      setName(`${firm} $${parseInt(accountSize, 10) / 1000}K #${conn.account_number || 'Live'}`);
      
      setMt5StatusMessage({
        type: 'success',
        text: `✓ Applied details from ${conn.name}`
      });
    } catch (err: any) {
      console.warn('Fetch details note:', err);
      // Still apply basic connection properties
      const firm = detectPropFirmName(conn.broker || conn.server || conn.name);
      if (conn.account_number) setAccountNumber(conn.account_number);
      applyPropFirmRules(firm);
      setMt5StatusMessage({
        type: 'success',
        text: `✓ Linked connection: ${conn.name}`
      });
    } finally {
      setIsVerifyingMT5(false);
    }
  };

  // Direct Live MT5 Authentication & Detail Extraction
  const handleVerifyAndConnectLiveMT5 = async () => {
    const cleanLogin = newMt5Login.trim();
    const cleanServer = newMt5Server.trim();
    const cleanPass = newMt5Password.trim();

    if (!cleanLogin) {
      setMt5StatusMessage({ type: 'error', text: 'MT5 Login ID / Account Number is required.' });
      return;
    }
    if (!cleanServer) {
      setMt5StatusMessage({ type: 'error', text: 'MT5 Server is mandatory. Please select or search for your broker server.' });
      return;
    }
    if (!cleanPass) {
      setMt5StatusMessage({ type: 'error', text: 'MT5 Password is required to authenticate live connection.' });
      return;
    }

    if (!window.tradingJournal?.mt5?.verifyAndConnect) {
      setMt5StatusMessage({ type: 'error', text: 'MT5 verification service is not available.' });
      return;
    }

    setIsVerifyingMT5(true);
    setMt5StatusMessage(null);

    try {
      const detectedBroker = detectPropFirmName(cleanServer);
      const res = await window.tradingJournal.mt5.verifyAndConnect({
        login: cleanLogin,
        password: cleanPass,
        server: cleanServer,
        broker: detectedBroker,
        targetFundedAccountId: account?.id,
        isFunded: true
      });

      if (res && res.success) {
        // Save the created connection ID
        setMt5ConnectionId(res.connection.id);
        
        // Auto-fill account form details from live MT5 account
        const firm = detectPropFirmName(res.accountInfo?.broker || detectedBroker || cleanServer);
        setPropFirmName(firm);
        setAccountNumber(cleanLogin);
        
        let detectedBal = 100000;
        if (res.accountInfo?.balance) {
          detectedBal = Math.round(res.accountInfo.balance);
          setAccountSize(String(detectedBal));
        }
        if (res.accountInfo?.currency) {
          setCurrency(res.accountInfo.currency);
        }

        const szLabel = detectedBal >= 1000 ? `${detectedBal / 1000}K` : String(detectedBal);
        setName(`${firm} $${szLabel} #${cleanLogin}`);
        applyPropFirmRules(firm, String(detectedBal));

        // Reload connection list
        await loadConnections();

        setMt5StatusMessage({
          type: 'success',
          text: `✓ MT5 Live Verified! Connected to ${cleanServer} (Balance: $${detectedBal.toLocaleString()} ${res.accountInfo?.currency || 'USD'}, Login: #${cleanLogin}). Details auto-filled below.`,
          details: res.accountInfo
        });
      } else {
        setMt5StatusMessage({
          type: 'error',
          text: `✗ Verification Failed: ${res?.message || 'Invalid credentials or server mismatch.'}`
        });
      }
    } catch (err: any) {
      setMt5StatusMessage({
        type: 'error',
        text: `✗ MT5 Authentication Failed: ${err.message || 'Could not connect to MT5 terminal.'}`
      });
    } finally {
      setIsVerifyingMT5(false);
    }
  };

  // Submit Handler
  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    console.log('[FundedAccountModal] handleSubmit triggered', { name, propFirmName, accountSize, currency, mt5ConnectionId, isAccountEdit: Boolean(account) });

    const cleanName = name.trim() || `${propFirmName || 'Prop Firm'} $${accountSize}`;
    const cleanFirm = propFirmName.trim() || 'Prop Firm';

    if (!window.tradingJournal) {
      console.error('[FundedAccountModal] window.tradingJournal is not available on window object!');
      alert('Error: tradingJournal Electron API is not available.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (account) {
        console.log('[FundedAccountModal] Updating funded account ID:', account.id);
        const res = await window.tradingJournal.funded.updateAccount(account.id, {
          name: cleanName,
          prop_firm_name: cleanFirm,
          account_number: accountNumber.trim() || undefined,
          account_size: parseFloat(accountSize) || 100000,
          currency,
          status,
          mt5_connection_id: mt5ConnectionId || undefined,
          notes: notes.trim()
        });
        console.log('[FundedAccountModal] Update result:', res);
      } else {
        const payload = {
          name: cleanName,
          prop_firm_name: cleanFirm,
          account_number: accountNumber.trim() || undefined,
          account_size: parseFloat(accountSize) || 100000,
          currency,
          status,
          mt5_connection_id: mt5ConnectionId || undefined,
          notes: notes.trim(),
          createDefaultPhase: true,
          profit_target_percent: parseFloat(profitTargetPercent) || 10,
          max_daily_loss_percent: parseFloat(maxDailyLossPercent) || 5,
          max_overall_loss_percent: parseFloat(maxOverallLossPercent) || 10,
          min_trading_days: parseInt(minTradingDays, 10) || 4
        };
        console.log('[FundedAccountModal] Creating funded account with payload:', payload);
        const res = await window.tradingJournal.funded.createAccount(payload as any);
        console.log('[FundedAccountModal] Account created successfully:', res);
      }
      onSaved();
      onClose();
    } catch (err: any) {
      console.error('[FundedAccountModal] Error during account save/create:', err);
      alert(`Error saving funded account: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedConnectionObj = connections.find(c => c.id === mt5ConnectionId);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Shield size={18} color="var(--warning)" />
          <span>{account ? 'Edit Funded Account Container' : 'Add Funded Prop Account'}</span>
        </div>
      }
      footer={
        <>
          <button onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button 
            type="button"
            onClick={(e) => {
              handleSubmit(e);
            }} 
            disabled={isSubmitting || !name.trim()} 
            className="btn btn-primary"
            style={{ padding: '8px 22px' }}
          >
            {isSubmitting ? 'Saving...' : account ? 'Save Changes' : 'Create Account & Phase 1'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        
        {/* ========================================================================= */}
        {/* MT5 LIVE CONNECTION & AUTO-FETCH SECTION */}
        {/* ========================================================================= */}
        <div style={{
          background: 'var(--bg-card-alt)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          padding: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Zap size={15} color="var(--accent-primary)" />
              <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '0.02em', textTransform: 'uppercase' }}>
                MT5 Live Connection & Auto-Fetch
              </span>
            </div>

            {/* Segmented Mode Selector */}
            <div style={{ display: 'flex', background: 'var(--bg-input)', padding: '2px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
              {connections.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMt5Mode('existing')}
                  style={{
                    padding: '4px 10px',
                    fontSize: '11px',
                    fontWeight: 700,
                    borderRadius: '4px',
                    border: 'none',
                    cursor: 'pointer',
                    background: mt5Mode === 'existing' ? 'var(--accent-primary)' : 'transparent',
                    color: mt5Mode === 'existing' ? '#fff' : 'var(--text-secondary)',
                    transition: 'all 0.15s ease'
                  }}
                >
                  Existing Connection
                </button>
              )}
              <button
                type="button"
                onClick={() => setMt5Mode('new_live')}
                style={{
                  padding: '4px 10px',
                  fontSize: '11px',
                  fontWeight: 700,
                  borderRadius: '4px',
                  border: 'none',
                  cursor: 'pointer',
                  background: mt5Mode === 'new_live' ? 'var(--accent-primary)' : 'transparent',
                  color: mt5Mode === 'new_live' ? '#fff' : 'var(--text-secondary)',
                  transition: 'all 0.15s ease'
                }}
              >
                Connect New MT5 Live
              </button>
              <button
                type="button"
                onClick={() => {
                  setMt5Mode('manual');
                  setMt5ConnectionId('');
                  setMt5StatusMessage(null);
                }}
                style={{
                  padding: '4px 10px',
                  fontSize: '11px',
                  fontWeight: 700,
                  borderRadius: '4px',
                  border: 'none',
                  cursor: 'pointer',
                  background: mt5Mode === 'manual' ? 'var(--accent-primary)' : 'transparent',
                  color: mt5Mode === 'manual' ? '#fff' : 'var(--text-secondary)',
                  transition: 'all 0.15s ease'
                }}
              >
                Manual (No MT5)
              </button>
            </div>
          </div>

          {/* Mode 1: Select Existing MT5 Connection */}
          {mt5Mode === 'existing' && connections.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px', alignItems: 'center' }}>
                <select
                  value={mt5ConnectionId}
                  onChange={(e) => handleSelectExistingConnection(e.target.value)}
                  className="select"
                  style={{ fontSize: '13px' }}
                >
                  <option value="">-- Choose MT5 Live Bridge Profile --</option>
                  {connections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.server ? `(${c.server})` : ''} - [{c.status || 'READY'}]
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleFetchConnectionDetails}
                  disabled={!mt5ConnectionId || isVerifyingMT5}
                  className="btn btn-secondary"
                  style={{ fontSize: '12px', padding: '8px 14px', gap: '6px', whiteSpace: 'nowrap' }}
                  title="Fetch live balance, currency and prop firm rules from this connection"
                >
                  <RefreshCw size={13} className={isVerifyingMT5 ? 'animate-spin' : ''} />
                  <span>Fetch Details</span>
                </button>
              </div>
            </div>
          )}

          {/* Mode 2: Connect New MT5 Live Account */}
          {mt5Mode === 'new_live' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  MT5 Server <span style={{ color: 'var(--loss)' }}>*</span>
                </label>
                <ServerDropdown
                  value={newMt5Server}
                  onChange={(srv, brk) => {
                    setNewMt5Server(srv);
                    if (brk && brk !== 'Custom') {
                      applyPropFirmRules(detectPropFirmName(brk));
                    }
                  }}
                  placeholder="Search prop firm server (e.g. FTMO-Server, FundingPips-Server, FundedNext-Demo)..."
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    MT5 Login ID / Account # <span style={{ color: 'var(--loss)' }}>*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 10928472"
                    value={newMt5Login}
                    onChange={(e) => setNewMt5Login(e.target.value)}
                    className="input mono"
                    style={{ fontSize: '13px' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    MT5 Password <span style={{ color: 'var(--loss)' }}>*</span>
                  </label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Trader or Read-Only password"
                      value={newMt5Password}
                      onChange={(e) => setNewMt5Password(e.target.value)}
                      className="input mono"
                      style={{ paddingRight: '36px', fontSize: '13px', width: '100%' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{
                        position: 'absolute',
                        right: '8px',
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        padding: '4px'
                      }}
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '2px' }}>
                <button
                  type="button"
                  onClick={handleVerifyAndConnectLiveMT5}
                  disabled={isVerifyingMT5 || !newMt5Login.trim() || !newMt5Server.trim() || !newMt5Password.trim()}
                  className="btn btn-primary"
                  style={{ fontSize: '12px', padding: '7px 16px', gap: '6px' }}
                >
                  <RefreshCw size={13} className={isVerifyingMT5 ? 'animate-spin' : ''} />
                  <span>{isVerifyingMT5 ? 'Verifying & Fetching...' : 'Verify & Fetch MT5 Details'}</span>
                </button>
              </div>
            </div>
          )}

          {/* MT5 Status / Feedback Notification */}
          {mt5StatusMessage && (
            <div style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '12px',
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: mt5StatusMessage.type === 'success' ? 'var(--profit-subtle)' : 'var(--loss-subtle)',
              border: `1px solid ${mt5StatusMessage.type === 'success' ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
              color: mt5StatusMessage.type === 'success' ? 'var(--profit)' : 'var(--loss)',
              animation: 'fadeIn 0.2s ease-out'
            }}>
              {mt5StatusMessage.type === 'success' ? <Check size={16} style={{ flexShrink: 0 }} /> : <AlertCircle size={16} style={{ flexShrink: 0 }} />}
              <span style={{ flex: 1 }}>{mt5StatusMessage.text}</span>
            </div>
          )}

          {/* Active MT5 Bridge Pill */}
          {mt5ConnectionId && selectedConnectionObj && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '6px 10px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-input)',
              border: '1px dashed var(--accent-primary)',
              fontSize: '11px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Link2 size={13} color="var(--accent-primary)" />
                <span style={{ color: 'var(--text-secondary)' }}>Linked Bridge:</span>
                <span className="mono" style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
                  {selectedConnectionObj.name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMt5ConnectionId('');
                  setMt5StatusMessage(null);
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: '11px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '3px'
                }}
              >
                <Unlink size={11} />
                <span>Unlink</span>
              </button>
            </div>
          )}
        </div>

        {/* Quick Prop Firm Presets (New Account Only) */}
        {!account && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Sparkles size={13} color="var(--warning)" /> Quick Firm Presets
            </span>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {['FTMO', 'Funding Pips', 'FundedNext', 'Apex', 'The5ers', 'MyFundedFX'].map(firm => (
                <button
                  key={firm}
                  type="button"
                  onClick={() => applyPropFirmRules(firm)}
                  className={`btn ${propFirmName === firm ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '11px', padding: '5px 12px' }}
                >
                  {firm}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Account Name */}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Funded Account Name *</label>
          <input
            type="text"
            required
            placeholder="e.g. FTMO $100K Swing"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input"
          />
        </div>

        {/* Prop Firm & Account # */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Prop Firm Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. FTMO, FundedNext, Apex"
              value={propFirmName}
              onChange={(e) => setPropFirmName(e.target.value)}
              className="input"
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Login ID / Account #</span>
              {mt5ConnectionId ? (
                <span style={{ color: 'var(--accent-primary)', fontSize: '11px', fontWeight: 600 }}>✓ MT5 Linked</span>
              ) : (
                <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>Optional</span>
              )}
            </label>
            <input
              type="text"
              placeholder="e.g. 10928472 (Optional)"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              className="input mono"
            />
          </div>
        </div>

        {/* Account Size, Currency & Status */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.2fr', gap: '12px' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Account Size ($)</label>
            <input
              type="number"
              value={accountSize}
              onChange={(e) => {
                setAccountSize(e.target.value);
                if (!account) {
                  const szNum = parseInt(e.target.value || '100000', 10);
                  const szLabel = !isNaN(szNum) && szNum >= 1000 ? `${szNum / 1000}K` : e.target.value;
                  setName(`${propFirmName} $${szLabel}`);
                }
              }}
              className="input mono"
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Currency</label>
            <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="select">
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="AUD">AUD ($)</option>
              <option value="CAD">CAD ($)</option>
              <option value="JPY">JPY (¥)</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Account Status</label>
            <select 
              value={normalizePropStatus(status)} 
              onChange={(e) => setStatus(e.target.value as any)} 
              className="select"
              style={{ fontWeight: 700 }}
            >
              {PROP_STATUS_OPTIONS.map(opt => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Phase 1 Challenge Configuration Presets (New Account Only) */}
        {!account && (
          <div style={{
            background: 'var(--bg-input)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}>
            <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <CheckCircle2 size={13} color="var(--profit)" />
              <span>Initial Phase 1 Challenge Risk Rules</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600 }}>Profit Target %</label>
                <input
                  type="number"
                  value={profitTargetPercent}
                  onChange={(e) => setProfitTargetPercent(e.target.value)}
                  className="input mono"
                  style={{ padding: '6px 8px', fontSize: '12px' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600 }}>Daily Loss %</label>
                <input
                  type="number"
                  value={maxDailyLossPercent}
                  onChange={(e) => setMaxDailyLossPercent(e.target.value)}
                  className="input mono"
                  style={{ padding: '6px 8px', fontSize: '12px' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600 }}>Max Loss %</label>
                <input
                  type="number"
                  value={maxOverallLossPercent}
                  onChange={(e) => setMaxOverallLossPercent(e.target.value)}
                  className="input mono"
                  style={{ padding: '6px 8px', fontSize: '12px' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600 }}>Min Days</label>
                <input
                  type="number"
                  value={minTradingDays}
                  onChange={(e) => setMinTradingDays(e.target.value)}
                  className="input mono"
                  style={{ padding: '6px 8px', fontSize: '12px' }}
                />
              </div>
            </div>
          </div>
        )}

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Account Notes</label>
          <textarea
            placeholder="Evaluation rules, account credentials reminder (no passwords)..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="textarea"
            style={{ minHeight: '60px' }}
          />
        </div>
      </form>
    </Modal>
  );
};
