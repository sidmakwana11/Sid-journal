import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  BookOpen, 
  Calendar, 
  BarChart3, 
  Target, 
  Wallet, 
  ShieldCheck, 
  Settings, 
  Plus, 
  ChevronDown, 
  ChevronRight,
  TrendingUp, 
  RefreshCw, 
  Check, 
  Sparkles,
  Sun,
  Moon,
  Landmark,
  Shield,
  Layers,
  User,
  StickyNote
} from 'lucide-react';
import { useAccount } from '../../context/AccountContext';
import { useTheme } from '../../context/ThemeContext';
import { PersonalAccount, FundedAccount, FundedPhase } from '../../types';
import { getPropStatusConfig, isPropFailed } from '../../utils/propStatus';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  unreviewedCount: number;
  onOpenAddTrade?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  unreviewedCount,
  onOpenAddTrade
}) => {
  const { selectedTarget, setSelectedTarget, triggerGlobalRefresh, syncNow, isSyncing } = useAccount();
  const { resolvedTheme, setTheme } = useTheme();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [personalAccounts, setPersonalAccounts] = useState<PersonalAccount[]>([]);
  const [fundedAccounts, setFundedAccounts] = useState<(FundedAccount & { phases?: FundedPhase[] })[]>([]);

  useEffect(() => {
    if (!window.tradingJournal) return;
    
    const loadAccounts = async () => {
      try {
        const [pa, fa] = await Promise.all([
          window.tradingJournal.accounts.getPersonal(),
          window.tradingJournal.funded.getAccounts()
        ]);
        setPersonalAccounts(pa);
        setFundedAccounts(fa);
      } catch (err) {
        console.error('Failed to load accounts in sidebar:', err);
      }
    };

    loadAccounts();
  }, [selectedTarget]);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'trades', label: 'Trade Journal', icon: BookOpen, badge: unreviewedCount > 0 ? `${unreviewedCount} NEW` : null },
    { id: 'notes', label: 'Important Notes', icon: StickyNote },
    { id: 'calendar', label: 'Calendar View', icon: Calendar },
    { id: 'analytics', label: 'Edge Analytics', icon: BarChart3 },
    { id: 'strategies', label: 'Playbook Strategies', icon: Target },
    { id: 'investments', label: 'Stock Investments', icon: Landmark },
    { id: 'personal', label: 'Personal Accounts', icon: Wallet },
    { id: 'funded', label: 'Funded Prop Phases', icon: ShieldCheck },
    { id: 'settings', label: 'System Settings', icon: Settings },
  ];

  const getActiveLabel = () => {
    if (selectedTarget.type === 'aggregated') return 'All Accounts (Aggregated)';
    if (selectedTarget.type === 'personal') {
      return selectedTarget.account?.name || 'Personal Account';
    }
    if (selectedTarget.type === 'phase') {
      const parentName = selectedTarget.fundedAccount?.name || 'Prop Account';
      const phaseName = selectedTarget.phase?.name || 'Phase';
      const isFailed = isPropFailed(selectedTarget.phase?.status, selectedTarget.phase?.is_rule_breached) || isPropFailed(selectedTarget.fundedAccount?.status);
      return `${parentName} • ${phaseName}${isFailed ? ' [FAILED]' : ''}`;
    }
    return 'Select Account';
  };

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  return (
    <aside className="sidebar">
      {/* Brand Header */}
      <div style={{ padding: '20px 18px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{
          width: '36px',
          height: '36px',
          borderRadius: '10px',
          background: 'linear-gradient(135deg, var(--accent-primary) 0%, var(--accent-primary-hover) 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          boxShadow: '0 4px 14px var(--accent-glow)',
          border: '1px solid rgba(255, 255, 255, 0.2)'
        }}>
          <TrendingUp size={20} strokeWidth={2.5} />
        </div>
        <div>
          <h2 style={{ fontSize: '15px', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-primary)', lineHeight: 1.1 }}>
            SID'S JOURNAL
          </h2>
          <span style={{ fontSize: '10px', color: 'var(--accent-primary)', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700 }}>
            Trading Analytics
          </span>
        </div>
      </div>

      {/* Account / Phase Switcher & Quick Add */}
      <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'var(--bg-input)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              padding: '9px 12px',
              color: 'var(--text-primary)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: 'var(--shadow-sm)',
              outline: 'none'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
              <div style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: selectedTarget.type === 'aggregated' ? '#a855f7' : selectedTarget.type === 'phase' ? 'var(--warning)' : 'var(--accent-primary)',
                boxShadow: '0 0 6px currentColor',
                flexShrink: 0
              }} />
              <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                {getActiveLabel()}
              </span>
            </div>
            <ChevronDown size={14} style={{ flexShrink: 0, opacity: 0.7 }} />
          </button>

          {/* Account Dropdown */}
          {isDropdownOpen && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                left: 0,
                right: 0,
                background: 'var(--bg-modal)',
                border: '1px solid var(--border-card)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-lg)',
                padding: '6px',
                zIndex: 100,
                maxHeight: '320px',
                overflowY: 'auto'
              }}
            >
              {/* Aggregated Portfolio Option */}
              <div
                onClick={() => {
                  setSelectedTarget({ type: 'aggregated' });
                  setIsDropdownOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 10px',
                  fontSize: '12px',
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer',
                  fontWeight: selectedTarget.type === 'aggregated' ? 700 : 500,
                  color: selectedTarget.type === 'aggregated' ? 'var(--accent-primary)' : 'var(--text-primary)',
                  background: selectedTarget.type === 'aggregated' ? 'var(--accent-primary-subtle)' : 'transparent'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Sparkles size={13} color="#a855f7" />
                  <span>All Accounts Aggregated</span>
                </div>
                {selectedTarget.type === 'aggregated' && <Check size={14} />}
              </div>

              <div style={{ height: '1px', background: 'var(--border-subtle)', margin: '4px 0' }} />

              {/* Personal Accounts Header */}
              <div style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', padding: '4px 8px', letterSpacing: '0.05em' }}>
                Personal Accounts
              </div>
              {personalAccounts.map(pa => {
                const isSelected = selectedTarget.type === 'personal' && selectedTarget.accountId === pa.id;
                return (
                  <div
                    key={pa.id}
                    onClick={() => {
                      setSelectedTarget({ type: 'personal', accountId: pa.id, account: pa });
                      setIsDropdownOpen(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '7px 10px',
                      fontSize: '12px',
                      borderRadius: 'var(--radius-sm)',
                      cursor: 'pointer',
                      color: isSelected ? 'var(--accent-primary)' : 'var(--text-primary)',
                      background: isSelected ? 'var(--accent-primary-subtle)' : 'transparent'
                    }}
                  >
                    <span>{pa.name}</span>
                    {isSelected && <Check size={14} />}
                  </div>
                );
              })}

              <div style={{ height: '1px', background: 'var(--border-subtle)', margin: '4px 0' }} />

              {/* Funded Accounts Header */}
              <div style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', padding: '4px 8px', letterSpacing: '0.05em' }}>
                Funded Prop Accounts
              </div>
              {fundedAccounts.map(fa => {
                const isAccountFail = isPropFailed(fa.status);
                return (
                  <div key={fa.id} style={{ marginBottom: '4px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 8px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                        {fa.name} ({fa.prop_firm_name})
                      </span>
                      {isAccountFail && (
                        <span style={{ fontSize: '9px', fontWeight: 800, color: 'var(--loss)', background: 'rgba(239, 68, 68, 0.15)', padding: '1px 5px', borderRadius: '4px' }}>
                          FAILED
                        </span>
                      )}
                    </div>
                    {(fa.phases || []).map(ph => {
                      const isSelected = selectedTarget.type === 'phase' && selectedTarget.phaseId === ph.id;
                      const isPhaseFail = isPropFailed(ph.status, ph.is_rule_breached) || isAccountFail;
                      const statusConf = getPropStatusConfig(ph.status);

                      return (
                        <div
                          key={ph.id}
                          onClick={() => {
                            setSelectedTarget({ type: 'phase', phaseId: ph.id, phase: ph, fundedAccount: fa });
                            setIsDropdownOpen(false);
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '6px 12px 6px 24px',
                            fontSize: '12px',
                            borderRadius: 'var(--radius-sm)',
                            cursor: 'pointer',
                            color: isSelected ? 'var(--accent-primary)' : isPhaseFail ? 'var(--text-secondary)' : 'var(--text-primary)',
                            background: isSelected ? 'var(--accent-primary-subtle)' : 'transparent'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden' }}>
                            <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                              ↳ {ph.name}
                            </span>
                            {isPhaseFail ? (
                              <span style={{ fontSize: '9px', fontWeight: 800, color: 'var(--loss)', background: 'rgba(239, 68, 68, 0.15)', padding: '1px 5px', borderRadius: '4px', flexShrink: 0 }}>
                                FAILED
                              </span>
                            ) : statusConf.key !== 'evaluation' ? (
                              <span style={{ fontSize: '9px', fontWeight: 700, color: statusConf.color, background: statusConf.bg, padding: '1px 5px', borderRadius: '4px', flexShrink: 0 }}>
                                {statusConf.shortLabel}
                              </span>
                            ) : null}
                          </div>
                          {isSelected && <Check size={14} style={{ flexShrink: 0 }} />}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Navigation List */}
      <nav style={{ flex: 1, minHeight: 0, padding: '14px 10px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '3px' }}>
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentTab(item.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '11px 14px',
                borderRadius: 'var(--radius-md)',
                background: isActive ? 'linear-gradient(90deg, var(--accent-primary-subtle) 0%, transparent 100%)' : 'transparent',
                color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                border: '1px solid',
                borderColor: isActive ? 'var(--border-hover)' : 'transparent',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: '13px',
                fontWeight: isActive ? 700 : 500,
                position: 'relative',
                transition: 'all 0.18s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Icon size={17} strokeWidth={isActive ? 2.5 : 2} color={isActive ? 'var(--accent-primary)' : 'currentColor'} />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span style={{
                  background: 'var(--warning-subtle)',
                  color: 'var(--warning)',
                  border: '1px solid var(--warning-border)',
                  padding: '2px 7px',
                  borderRadius: '10px',
                  fontSize: '10px',
                  fontWeight: 800
                }}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Sid's Profile & MT5 Controls */}
      <div style={{ padding: '12px 14px', borderTop: '1px solid var(--border-color)', background: 'var(--bg-card-alt)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {/* Clickable Sid's Profile Widget */}
        <div
          onClick={() => setCurrentTab('profile')}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 10px',
            borderRadius: 'var(--radius-md)',
            background: currentTab === 'profile' ? 'var(--accent-primary-subtle)' : 'var(--bg-input)',
            border: '1px solid',
            borderColor: currentTab === 'profile' ? 'var(--accent-primary)' : 'var(--border-subtle)',
            cursor: 'pointer',
            transition: 'all 0.18s ease',
            boxShadow: currentTab === 'profile' ? '0 0 14px var(--accent-glow)' : 'var(--shadow-sm)'
          }}
          title="Open Sid's Profile, Goals & Habit Tracker"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', overflow: 'hidden' }}>
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <div
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, var(--accent-primary) 0%, #a855f7 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  fontSize: '14px',
                  fontWeight: 900,
                  boxShadow: '0 2px 8px rgba(56, 189, 248, 0.35)',
                  border: '1px solid rgba(255, 255, 255, 0.2)'
                }}
              >
                S
              </div>
              {/* Active Pulse Dot */}
              <div
                style={{
                  position: 'absolute',
                  bottom: '-1px',
                  right: '-1px',
                  width: '9px',
                  height: '9px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--profit)',
                  border: '2px solid var(--bg-card)',
                  boxShadow: '0 0 6px var(--profit)'
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <span
                style={{
                  fontSize: '13px',
                  fontWeight: 800,
                  color: currentTab === 'profile' ? 'var(--accent-primary)' : 'var(--text-primary)',
                  whiteSpace: 'nowrap',
                  textOverflow: 'ellipsis',
                  overflow: 'hidden',
                  lineHeight: 1.2
                }}
              >
                Sid's Profile
              </span>
              <span
                style={{
                  fontSize: '10px',
                  color: 'var(--text-secondary)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  lineHeight: 1.2
                }}
              >
                23y • Habits & Goals
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            {/* Quick Theme Toggle Icon */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleTheme();
              }}
              className="btn btn-ghost"
              style={{ padding: '5px', borderRadius: 'var(--radius-sm)', color: 'var(--text-secondary)' }}
              title={`Switch to ${resolvedTheme === 'dark' ? 'Light' : 'Dark'} Mode`}
            >
              {resolvedTheme === 'dark' ? <Sun size={15} color="#fbbf24" /> : <Moon size={15} color="#6366f1" />}
            </button>
          </div>
        </div>

        {/* Sync MT5 Button */}
        <button
          onClick={syncNow}
          disabled={isSyncing}
          className="btn btn-secondary"
          style={{ width: '100%', fontSize: '11px', padding: '6px 10px', justifyContent: 'center' }}
        >
          <RefreshCw size={12} className={isSyncing ? 'animate-spin' : ''} />
          <span>{isSyncing ? 'Syncing...' : 'Sync MT5 Now'}</span>
        </button>
      </div>
    </aside>
  );
};
