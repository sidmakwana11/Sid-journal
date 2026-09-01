import React from 'react';
import { RefreshCw, Plus, CheckCircle, AlertCircle, Shield, CreditCard, Sparkles, Globe, Sun, Moon } from 'lucide-react';
import { useAccount } from '../../context/AccountContext';
import { useTheme } from '../../context/ThemeContext';

interface HeaderProps {
  onOpenAddTrade: () => void;
  unreviewedCount: number;
  onReviewTrades: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenAddTrade, unreviewedCount, onReviewTrades }) => {
  const { selectedTarget, syncNow, isSyncing, lastSyncMessage } = useAccount();
  const { resolvedTheme, toggleTheme } = useTheme();

  const renderTargetBadge = () => {
    if (selectedTarget.type === 'all') {
      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span className="badge badge-blue" style={{ padding: '4px 12px', fontSize: '11px' }}>
            <Globe size={13} />
            <span>Aggregated Portfolio</span>
          </span>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            All accounts and prop phases combined
          </span>
        </div>
      );
    }
    if (selectedTarget.type === 'personal') {
      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span className="badge badge-profit" style={{ padding: '4px 12px', fontSize: '11px' }}>
            <CreditCard size={13} />
            <span>{selectedTarget.account.name}</span>
          </span>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            Broker: <strong>{selectedTarget.account.broker || 'Manual'}</strong> · Currency: <strong>{selectedTarget.account.currency}</strong>
          </span>
        </div>
      );
    }
    if (selectedTarget.type === 'phase') {
      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span className="badge badge-amber" style={{ padding: '4px 12px', fontSize: '11px' }}>
            <Shield size={13} />
            <span>{selectedTarget.fundedAccount.prop_firm_name} → {selectedTarget.phase.name}</span>
          </span>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            Size: <strong>${selectedTarget.phase.account_size.toLocaleString()}</strong> · Phase: <strong>{selectedTarget.phase.phase_type.toUpperCase()}</strong>
          </span>
        </div>
      );
    }
  };

  return (
    <header className="topbar">
      <div>
        {renderTargetBadge()}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        {lastSyncMessage && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '11px',
            fontWeight: 600,
            color: lastSyncMessage.includes('Failed') ? 'var(--loss)' : 'var(--profit)',
            background: lastSyncMessage.includes('Failed') ? 'var(--loss-subtle)' : 'var(--profit-subtle)',
            padding: '5px 12px',
            borderRadius: 'var(--radius-md)',
            border: `1px solid ${lastSyncMessage.includes('Failed') ? 'var(--loss-border)' : 'var(--profit-border)'}`
          }}>
            {lastSyncMessage.includes('Failed') ? <AlertCircle size={13} /> : <CheckCircle size={13} />}
            <span>{lastSyncMessage}</span>
          </div>
        )}

        {unreviewedCount > 0 && (
          <button
            onClick={onReviewTrades}
            className="btn"
            style={{
              background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
              color: '#ffffff',
              fontSize: '12px',
              padding: '6px 14px',
              boxShadow: '0 2px 10px rgba(245, 158, 11, 0.4)',
              border: '1px solid rgba(255, 255, 255, 0.2)'
            }}
          >
            <Sparkles size={14} />
            <span>Review {unreviewedCount} Trades</span>
          </button>
        )}

        {/* Quick Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          className="btn btn-secondary"
          style={{
            fontSize: '12px',
            padding: '6px 10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 'var(--radius-md)'
          }}
          title={`Switch to ${resolvedTheme === 'dark' ? 'Light' : 'Dark'} Mode`}
        >
          {resolvedTheme === 'dark' ? (
            <Sun size={15} color="#fbbf24" />
          ) : (
            <Moon size={15} color="#3b82f6" />
          )}
        </button>

        <button
          onClick={syncNow}
          disabled={isSyncing}
          className="btn btn-secondary"
          style={{ fontSize: '12px', padding: '6px 13px' }}
          title="Synchronize closed trades from MT5"
        >
          <RefreshCw size={13} className={isSyncing ? 'animate-spin' : ''} />
          <span>{isSyncing ? 'Syncing...' : 'Sync MT5'}</span>
        </button>

        <button
          onClick={onOpenAddTrade}
          className="btn btn-primary"
          style={{ fontSize: '12px', padding: '6px 14px' }}
        >
          <Plus size={14} />
          <span>+ Add Trade</span>
        </button>
      </div>
    </header>
  );
};
