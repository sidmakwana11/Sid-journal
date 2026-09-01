import React, { useState } from 'react';
import { Wallet, Plus, Edit3, Trash2, ArrowRight, Check, BarChart3 } from 'lucide-react';
import { useAccount } from '../context/AccountContext';
import { PersonalAccountModal } from '../components/accounts/PersonalAccountModal';
import { PersonalAccountAnalyticsView } from '../components/accounts/PersonalAccountAnalyticsView';
import { TradeAddModal } from '../components/trades/TradeAddModal';
import { PersonalAccount } from '../types';
import { formatCurrency, formatPercent } from '../utils/formatters';

export const PersonalAccountsPage: React.FC = () => {
  const { personalAccounts, triggerGlobalRefresh, selectedTarget, setSelectedTarget } = useAccount();

  const [activeAnalyticsAccount, setActiveAnalyticsAccount] = useState<PersonalAccount | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<PersonalAccount | null>(null);
  const [isTradeAddOpen, setIsTradeAddOpen] = useState(false);

  const handleEdit = (acc: PersonalAccount, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedAccount(acc);
    setIsModalOpen(true);
  };

  const handleCreate = () => {
    setSelectedAccount(null);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (confirm('Delete this personal account and all its trades?')) {
      await window.tradingJournal.accounts.deletePersonal(id);
      triggerGlobalRefresh();
    }
  };

  if (activeAnalyticsAccount) {
    const currentAccount = personalAccounts.find(a => a.id === activeAnalyticsAccount.id) || activeAnalyticsAccount;
    return (
      <PersonalAccountAnalyticsView
        account={currentAccount}
        onBack={() => setActiveAnalyticsAccount(null)}
      />
    );
  }

  return (
    <div className="page-body">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.02em' }}>Personal Trading Accounts</h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
            Manage private brokerage accounts, explore dedicated trade histories, and track execution analytics.
          </p>
        </div>

        <button onClick={handleCreate} className="btn btn-primary" style={{ fontSize: '13px', padding: '9px 18px' }}>
          <Plus size={15} strokeWidth={2.5} />
          <span>Add Personal Account</span>
        </button>
      </div>

      {personalAccounts.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {personalAccounts.map(acc => {
            const isProfit = (acc.net_pnl || 0) >= 0;
            const isActive = selectedTarget.type === 'personal' && selectedTarget.accountId === acc.id;
            const computedBalance = acc.current_balance ?? (Number(acc.initial_balance) + Number(acc.net_pnl || 0));

            return (
              <div 
                key={acc.id} 
                className="card" 
                style={{ 
                  padding: '20px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                  border: isActive ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)',
                  boxShadow: isActive ? '0 0 24px var(--accent-glow)' : 'var(--shadow-sm)',
                  borderRadius: 'var(--radius-lg)',
                  transition: 'all 0.2s ease'
                }}
              >
                {/* Top Row: Name + Broker + Live Balance beside it */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '10px',
                        background: 'linear-gradient(135deg, var(--accent-primary-subtle) 0%, transparent 100%)',
                        border: '1px solid var(--border-hover)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--accent-primary)',
                        flexShrink: 0
                      }}>
                        <Wallet size={19} />
                      </div>
                      
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <h2 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.01em' }}>
                          {acc.name}
                        </h2>
                        {acc.broker && (
                          <span className="badge badge-neutral" style={{ fontSize: '10px', padding: '2px 7px', fontWeight: 700 }}>
                            {acc.broker}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Beside Name: Live Balance */}
                    <div style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '6px', 
                      background: 'var(--bg-input)', 
                      padding: '6px 14px', 
                      borderRadius: 'var(--radius-md)', 
                      border: '1px solid var(--border-color)' 
                    }}>
                      <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.04em' }}>
                        Balance:
                      </span>
                      <strong className="mono" style={{ fontSize: '14px', fontWeight: 800, color: 'var(--accent-primary)' }}>
                        ${Number(computedBalance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {acc.currency}
                      </strong>
                    </div>
                  </div>

                  {/* Trade Count Badge */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      Total Trades: <strong className="mono" style={{ color: 'var(--text-primary)' }}>{acc.trade_count || 0}</strong>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      Win Rate: <strong className="mono" style={{ color: (acc.win_rate || 0) >= 50 ? 'var(--profit)' : 'var(--warning)' }}>{formatPercent(acc.win_rate || 0)}</strong>
                    </div>
                  </div>
                </div>

                {/* Bottom Row: Select Workspace, Edit, Delete on Left, View Analytics on Right */}
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between', 
                  borderTop: '1px solid var(--border-subtle)', 
                  paddingTop: '14px', 
                  gap: '12px', 
                  flexWrap: 'wrap' 
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      onClick={() => setSelectedTarget({ type: 'personal', accountId: acc.id, account: acc })}
                      className={`btn ${isActive ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ fontSize: '12px', padding: '6px 14px' }}
                    >
                      {isActive ? (
                        <>
                          <Check size={14} />
                          <span>Active Workspace</span>
                        </>
                      ) : (
                        <>
                          <span>Select Workspace</span>
                          <ArrowRight size={13} />
                        </>
                      )}
                    </button>

                    <button 
                      onClick={(e) => handleEdit(acc, e)} 
                      className="btn btn-ghost" 
                      style={{ padding: '6px 10px', color: 'var(--text-secondary)', fontSize: '12px', gap: '4px' }} 
                      title="Edit Account"
                    >
                      <Edit3 size={14} />
                      <span>Edit</span>
                    </button>

                    <button 
                      onClick={(e) => handleDelete(acc.id, e)} 
                      className="btn btn-ghost" 
                      style={{ padding: '6px 10px', color: 'var(--loss)', fontSize: '12px', gap: '4px' }} 
                      title="Delete Account"
                    >
                      <Trash2 size={14} />
                      <span>Delete</span>
                    </button>
                  </div>

                  <div>
                    <button
                      onClick={() => setActiveAnalyticsAccount(acc)}
                      className="btn btn-primary"
                      style={{ 
                        padding: '7px 16px', 
                        fontSize: '12px', 
                        gap: '6px', 
                        fontWeight: 700 
                      }}
                      title="View trade journal, history and analytics for this account"
                    >
                      <BarChart3 size={15} />
                      <span>View Journal & Analytics</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card" style={{ textAlign: 'center', padding: '54px 24px' }}>
          <Wallet size={40} color="var(--text-muted)" style={{ margin: '0 auto 14px auto' }} />
          <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '8px', color: 'var(--text-primary)' }}>No Personal Accounts Configured</h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px', maxWidth: '420px', margin: '0 auto 20px auto' }}>
            Add your personal broker accounts (IC Markets, Pepperstone, etc.) to start importing MT5 trades and tracking discipline.
          </p>
          <button onClick={handleCreate} className="btn btn-primary" style={{ padding: '10px 22px' }}>
            <Plus size={15} strokeWidth={2.5} />
            <span>Create Personal Account</span>
          </button>
        </div>
      )}

      {/* Account Settings Modal */}
      {isModalOpen && (
        <PersonalAccountModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          account={selectedAccount}
          onSaved={() => triggerGlobalRefresh()}
        />
      )}

      {/* Quick Trade Add Modal */}
      {isTradeAddOpen && (
        <TradeAddModal
          isOpen={isTradeAddOpen}
          onClose={() => setIsTradeAddOpen(false)}
          onSaved={() => triggerGlobalRefresh()}
        />
      )}
    </div>
  );
};
