import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { PersonalAccount, MT5Connection } from '../../types';
import { ServerDropdown } from '../common/ServerDropdown';
import { 
  Wallet, 
  Server, 
  Key, 
  Eye, 
  EyeOff, 
  RefreshCw, 
  Link2, 
  Unlink, 
  Zap, 
  AlertCircle,
  CheckCircle2,
  Download
} from 'lucide-react';

interface PersonalAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  account: PersonalAccount | null;
  onSaved: () => void;
}

export const PersonalAccountModal: React.FC<PersonalAccountModalProps> = ({
  isOpen,
  onClose,
  account,
  onSaved
}) => {
  const [name, setName] = useState('');
  const [broker, setBroker] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [initialBalance, setInitialBalance] = useState('10000');
  const [mt5ConnectionId, setMt5ConnectionId] = useState('');
  const [notes, setNotes] = useState('');

  // MT5 Live Connection States
  const [connections, setConnections] = useState<MT5Connection[]>([]);
  const [mt5Mode, setMt5Mode] = useState<'existing' | 'new_live' | 'manual'>('new_live');
  
  // Direct MT5 Connect States
  const [newMt5Server, setNewMt5Server] = useState('Deriv-Demo');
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
          const personalConn = conns.find(c => !c.name.toLowerCase().includes('funded') && !c.broker?.toLowerCase().includes('funded'));
          if (personalConn) {
            setMt5Mode('existing');
            setMt5ConnectionId(personalConn.id);
          } else {
            setMt5Mode('new_live');
          }
        } else if (!account) {
          setMt5Mode('new_live');
        }
      });
    }

    if (account) {
      setName(account.name);
      setBroker(account.broker || '');
      setAccountNumber(account.account_number || '');
      setCurrency(account.currency || 'USD');
      setInitialBalance(String(account.initial_balance || 10000));
      setMt5ConnectionId(account.mt5_connection_id || '');
      setNotes(account.notes || '');
      setMt5Mode(account.mt5_connection_id ? 'existing' : 'manual');
    } else {
      setName('Personal Account');
      setBroker('Deriv');
      setAccountNumber('');
      setCurrency('USD');
      setInitialBalance('10000');
      setMt5ConnectionId('');
      setNotes('');
      setNewMt5Server('Deriv-Demo');
      setNewMt5Login('');
      setNewMt5Password('');
    }
  }, [account, isOpen]);

  // Fetch details from existing MT5 connection profile
  const handleFetchConnectionDetails = async () => {
    if (!mt5ConnectionId) {
      setMt5StatusMessage({ type: 'error', text: 'Please select an MT5 connection first.' });
      return;
    }

    const conn = connections.find((c) => c.id === mt5ConnectionId);
    if (!conn) return;

    setIsVerifyingMT5(true);
    setMt5StatusMessage(null);

    try {
      if (conn.account_number && conn.server && window.tradingJournal?.mt5?.verifyAndConnect) {
        const res = await window.tradingJournal.mt5.verifyAndConnect({
          login: conn.account_number,
          password: '',
          server: conn.server,
          broker: conn.broker,
          targetAccountId: account?.id
        });

        if (res?.accountInfo) {
          const info = res.accountInfo;
          const detectedBroker = info.broker || conn.broker || conn.server || 'Broker';
          setBroker(detectedBroker);
          setAccountNumber(info.account_number || conn.account_number || '');
          if (info.currency) setCurrency(info.currency);
          
          const bal = info.balance || 10000;
          setInitialBalance(String(bal));
          setName(`${detectedBroker} #${info.account_number || conn.account_number || 'Live'}`);

          setMt5StatusMessage({
            type: 'success',
            text: `✓ MT5 Details Synced: ${conn.server} (Balance: $${bal.toLocaleString()} ${info.currency || 'USD'}, Login: #${info.account_number})`
          });
          return;
        }
      }

      // Default apply from connection profile
      const detectedBroker = conn.broker || conn.server || conn.name;
      if (conn.account_number) setAccountNumber(conn.account_number);
      setBroker(detectedBroker);
      setName(`${detectedBroker} #${conn.account_number || 'Live'}`);
      
      setMt5StatusMessage({
        type: 'success',
        text: `✓ Linked connection: ${conn.name}`
      });
    } catch (err: any) {
      console.warn('Could not auto-fetch deep MT5 details:', err);
      const detectedBroker = conn.broker || conn.server || conn.name;
      if (conn.account_number) setAccountNumber(conn.account_number);
      setBroker(detectedBroker);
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
      const brokerCandidate = cleanServer.split('-')[0] || cleanServer;
      const res = await window.tradingJournal.mt5.verifyAndConnect({
        login: cleanLogin,
        password: cleanPass,
        server: cleanServer,
        broker: brokerCandidate,
        targetAccountId: account?.id
      });

      if (res && res.success) {
        setMt5ConnectionId(res.connection.id);
        
        const detectedBroker = res.accountInfo?.broker || brokerCandidate;
        setBroker(detectedBroker);
        setAccountNumber(cleanLogin);
        
        let detectedBal = 10000;
        if (res.accountInfo?.balance) {
          detectedBal = Math.round(res.accountInfo.balance * 100) / 100;
          setInitialBalance(String(detectedBal));
        }

        if (res.accountInfo?.currency) {
          setCurrency(res.accountInfo.currency);
        }

        setName(`${detectedBroker} #${cleanLogin}`);

        setMt5StatusMessage({
          type: 'success',
          text: `✓ Successfully verified & authenticated MT5 Account #${cleanLogin} on ${cleanServer}! Live Balance: $${detectedBal.toLocaleString()} ${res.accountInfo?.currency || 'USD'}. ${res.tradesImported || 0} historical trades loaded.`,
          details: res.accountInfo
        });

        await loadConnections();
      } else {
        setMt5StatusMessage({
          type: 'error',
          text: res?.message || 'Authentication failed. Please verify your Login ID, Server, and Password.'
        });
      }
    } catch (err: any) {
      setMt5StatusMessage({
        type: 'error',
        text: err.message || 'Failed to authenticate with MT5. Ensure MetaTrader 5 desktop is open.'
      });
    } finally {
      setIsVerifyingMT5(false);
    }
  };

  const handleSelectConnection = (connId: string) => {
    setMt5ConnectionId(connId);
    if (connId) {
      const conn = connections.find((c) => c.id === connId);
      if (conn) {
        if (conn.broker) setBroker(conn.broker);
        if (conn.account_number) setAccountNumber(conn.account_number);
        if (!name || name === 'Personal Account' || name.startsWith('MT5')) {
          setName(`${conn.broker || 'Personal'} #${conn.account_number || 'Live'}`);
        }
      }
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!name.trim()) {
      alert('Please enter an account name.');
      return;
    }

    if (!window.tradingJournal) {
      alert('Error: tradingJournal Electron API is not available.');
      return;
    }

    setIsSubmitting(true);
    try {
      const activeConnectionId = mt5Mode === 'manual' ? undefined : (mt5ConnectionId || undefined);

      if (account) {
        await window.tradingJournal.accounts.updatePersonal(account.id, {
          name: name.trim(),
          broker: broker.trim() || 'Personal Broker',
          account_number: accountNumber.trim() || undefined,
          currency,
          initial_balance: parseFloat(initialBalance) || 0,
          mt5_connection_id: activeConnectionId,
          notes: notes.trim()
        });
      } else {
        await window.tradingJournal.accounts.createPersonal({
          name: name.trim(),
          broker: broker.trim() || 'Personal Broker',
          account_number: accountNumber.trim() || undefined,
          currency,
          initial_balance: parseFloat(initialBalance) || 0,
          mt5_connection_id: activeConnectionId,
          notes: notes.trim()
        });
      }
      onSaved();
      onClose();
    } catch (err: any) {
      console.error('[PersonalAccountModal] Error saving personal account:', err);
      alert(`Error saving personal account: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Wallet size={18} color="var(--accent-primary)" />
          <span>{account ? 'Edit Personal Account' : 'Add Personal Trading Account'}</span>
        </div>
      }
      footer={
        <>
          <button onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={isSubmitting || !name.trim()} className="btn btn-primary">
            {isSubmitting ? 'Saving...' : account ? 'Save Changes' : 'Create Account'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* MT5 Connection Integration Panel */}
        <div style={{
          background: 'linear-gradient(145deg, rgba(16, 185, 129, 0.06), rgba(59, 130, 246, 0.04))',
          border: '1px solid rgba(16, 185, 129, 0.25)',
          borderRadius: 'var(--radius-lg)',
          padding: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                background: 'rgba(16, 185, 129, 0.15)',
                color: 'var(--accent-primary)',
                padding: '5px',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Zap size={16} />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>MT5 Live Connection & Detail Sync</span>
                  <span style={{ fontSize: '10px', background: 'rgba(16, 185, 129, 0.2)', color: 'var(--accent-primary)', padding: '1px 6px', borderRadius: '4px', fontWeight: 700 }}>LIVE</span>
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  Connect directly to your MT5 account to auto-extract balance, currency & closed trades
                </div>
              </div>
            </div>

            {/* Mode Switcher */}
            <div style={{ display: 'flex', background: 'var(--bg-input)', padding: '2px', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
              {connections.length > 0 && (
                <button
                  type="button"
                  onClick={() => { setMt5Mode('existing'); setMt5StatusMessage(null); }}
                  style={{
                    padding: '4px 8px',
                    fontSize: '11px',
                    fontWeight: mt5Mode === 'existing' ? 600 : 400,
                    borderRadius: '4px',
                    border: 'none',
                    background: mt5Mode === 'existing' ? 'var(--accent-primary)' : 'transparent',
                    color: mt5Mode === 'existing' ? '#000' : 'var(--text-muted)',
                    cursor: 'pointer'
                  }}
                >
                  Existing
                </button>
              )}
              <button
                type="button"
                onClick={() => { setMt5Mode('new_live'); setMt5StatusMessage(null); }}
                style={{
                  padding: '4px 8px',
                  fontSize: '11px',
                  fontWeight: mt5Mode === 'new_live' ? 600 : 400,
                  borderRadius: '4px',
                  border: 'none',
                  background: mt5Mode === 'new_live' ? 'var(--accent-primary)' : 'transparent',
                  color: mt5Mode === 'new_live' ? '#000' : 'var(--text-muted)',
                  cursor: 'pointer'
                }}
              >
                Connect New
              </button>
              <button
                type="button"
                onClick={() => { setMt5Mode('manual'); setMt5ConnectionId(''); setMt5StatusMessage(null); }}
                style={{
                  padding: '4px 8px',
                  fontSize: '11px',
                  fontWeight: mt5Mode === 'manual' ? 600 : 400,
                  borderRadius: '4px',
                  border: 'none',
                  background: mt5Mode === 'manual' ? 'var(--accent-primary)' : 'transparent',
                  color: mt5Mode === 'manual' ? '#000' : 'var(--text-muted)',
                  cursor: 'pointer'
                }}
              >
                Manual
              </button>
            </div>
          </div>

          {/* Mode 1: Select Existing MT5 Connection */}
          {mt5Mode === 'existing' && connections.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <select
                  value={mt5ConnectionId}
                  onChange={(e) => handleSelectConnection(e.target.value)}
                  className="select"
                  style={{ flex: 1, fontSize: '12px' }}
                >
                  <option value="">-- Select Active MT5 Connection --</option>
                  {connections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.server ? `(${c.server})` : ''} - [{c.status}]
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleFetchConnectionDetails}
                  disabled={!mt5ConnectionId || isVerifyingMT5}
                  className="btn btn-secondary"
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', whiteSpace: 'nowrap', padding: '0 12px' }}
                  title="Fetch live balance, currency, and details from MT5"
                >
                  {isVerifyingMT5 ? <RefreshCw size={13} className="spin" /> : <Download size={13} />}
                  <span>{isVerifyingMT5 ? 'Fetching...' : 'Fetch Details'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Mode 2: Connect New MT5 Live */}
          {mt5Mode === 'new_live' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div>
                <label className="form-label" style={{ fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '4px' }}>
                  <Server size={12} color="var(--accent-primary)" />
                  <span>Personal Broker Server *</span>
                </label>
                <ServerDropdown
                  value={newMt5Server}
                  onChange={(val) => {
                    setNewMt5Server(val);
                    const brokerName = val.split('-')[0] || val;
                    setBroker(brokerName);
                  }}
                  placeholder="Select or search MT5 Server (e.g. Deriv-Demo, ICMarketsSC-Live)..."
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label className="form-label" style={{ fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '4px' }}>
                    <Key size={12} color="var(--accent-primary)" />
                    <span>Login ID / Account # *</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 41222284"
                    value={newMt5Login}
                    onChange={(e) => {
                      setNewMt5Login(e.target.value);
                      setAccountNumber(e.target.value);
                    }}
                    className="input mono"
                    style={{ fontSize: '12px' }}
                  />
                </div>

                <div>
                  <label className="form-label" style={{ fontSize: '11px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span>MT5 Password *</span>
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Read-only / Investor works</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="MT5 Password"
                      value={newMt5Password}
                      onChange={(e) => setNewMt5Password(e.target.value)}
                      className="input mono"
                      style={{ fontSize: '12px', paddingRight: '32px' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{
                        position: 'absolute',
                        right: '8px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                    >
                      {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleVerifyAndConnectLiveMT5}
                disabled={isVerifyingMT5 || !newMt5Login.trim() || !newMt5Server.trim() || !newMt5Password.trim()}
                className="btn btn-primary"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  fontSize: '12px',
                  padding: '8px',
                  fontWeight: 600
                }}
              >
                {isVerifyingMT5 ? (
                  <>
                    <RefreshCw size={14} className="spin" />
                    <span>Verifying Credentials & Fetching MT5 Details...</span>
                  </>
                ) : (
                  <>
                    <Link2 size={14} />
                    <span>Verify & Fetch MT5 Details</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Mode 3: Manual Mode note */}
          {mt5Mode === 'manual' && (
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Unlink size={13} />
              <span>Manual mode selected. No live MT5 bridge will be attached. Trades can be logged manually or imported via HTML/CSV file.</span>
            </div>
          )}

          {/* Status Message */}
          {mt5StatusMessage && (
            <div style={{
              padding: '8px 10px',
              borderRadius: 'var(--radius-md)',
              fontSize: '11px',
              lineHeight: 1.4,
              display: 'flex',
              alignItems: 'flex-start',
              gap: '6px',
              background: mt5StatusMessage.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
              border: `1px solid ${mt5StatusMessage.type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
              color: mt5StatusMessage.type === 'success' ? 'var(--accent-primary)' : 'var(--accent-danger)'
            }}>
              {mt5StatusMessage.type === 'success' ? <CheckCircle2 size={14} style={{ marginTop: '1px', flexShrink: 0 }} /> : <AlertCircle size={14} style={{ marginTop: '1px', flexShrink: 0 }} />}
              <span>{mt5StatusMessage.text}</span>
            </div>
          )}
        </div>

        {/* Account Details Form */}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Account Name *</label>
          <input
            type="text"
            required
            placeholder="e.g. Deriv Main Demo / IC Markets Live"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input"
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Broker Name *</label>
            <input
              type="text"
              placeholder="e.g. Deriv, IC Markets, Exness"
              value={broker}
              onChange={(e) => setBroker(e.target.value)}
              className="input"
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Login ID / Account #</span>
              {mt5ConnectionId ? (
                <span style={{ color: 'var(--accent-primary)', fontSize: '11px', fontWeight: 600 }}>✓ MT5 Synced</span>
              ) : (
                <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>Optional</span>
              )}
            </label>
            <input
              type="text"
              placeholder="Auto-synced or optional"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              className="input mono"
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Starting Balance</label>
            <input
              type="number"
              value={initialBalance}
              onChange={(e) => setInitialBalance(e.target.value)}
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
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Account Notes</label>
          <textarea
            placeholder="Discretionary rules, risk tier notes..."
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
