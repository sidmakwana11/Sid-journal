import React, { useState } from 'react';
import {
  Shield,
  Plus,
  Edit3,
  Trash2,
  ArrowRight,
  Check,
  BarChart3,
  Zap,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  Layers,
  Sparkles,
  TrendingUp,
  AlertOctagon,
  Target,
  DollarSign
} from 'lucide-react';
import { useAccount } from '../context/AccountContext';
import { FundedAccountModal } from '../components/accounts/FundedAccountModal';
import { FundedPhaseModal } from '../components/accounts/FundedPhaseModal';
import { FundedAccountAnalyticsView } from '../components/accounts/FundedAccountAnalyticsView';
import { TradeAddModal } from '../components/trades/TradeAddModal';
import { FundedAccount, FundedPhase, PropAccountStatus } from '../types';
import { PROP_STATUS_OPTIONS, getPropStatusConfig, normalizePropStatus, isPropFailed } from '../utils/propStatus';
import { formatCurrency, formatPercent } from '../utils/formatters';

export const FundedAccountsPage: React.FC = () => {
  const { fundedAccounts, triggerGlobalRefresh, selectedTarget, setSelectedTarget } = useAccount();

  // Active Analytics Detail Screen
  const [activeAnalyticsAccount, setActiveAnalyticsAccount] = useState<{ account: FundedAccount; phaseId?: string } | null>(null);

  // Filter state: 'all' | 'evaluation' | 'phase1_passed' | 'phase2_passed' | 'live_funded' | 'failed'
  const [statusFilter, setStatusFilter] = useState<string>('evaluation');

  // Selected phase per account dropdown map
  const [selectedPhaseMap, setSelectedPhaseMap] = useState<Record<string, string>>({});

  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<FundedAccount | null>(null);

  const [isPhaseModalOpen, setIsPhaseModalOpen] = useState(false);
  const [activeParentAccountId, setActiveParentAccountId] = useState<string>('');
  const [selectedPhase, setSelectedPhase] = useState<FundedPhase | null>(null);

  const [isTradeAddOpen, setIsTradeAddOpen] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<string | null>(null);

  const handleEditAccount = (acc: FundedAccount, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedAccount(acc);
    setIsAccountModalOpen(true);
  };

  const handleCreateAccount = () => {
    setSelectedAccount(null);
    setIsAccountModalOpen(true);
  };

  const handleAddPhase = (fa: FundedAccount, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setActiveParentAccountId(fa.id);
    setSelectedPhase(null);
    setIsPhaseModalOpen(true);
  };

  const handleDeleteAccount = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (confirm('Delete this funded account and all its phases and trades?')) {
      await window.tradingJournal.funded.deleteAccount(id);
      triggerGlobalRefresh();
    }
  };

  const handleQuickStatusChange = async (fa: FundedAccount, activePhase: FundedPhase | undefined, newStatus: string) => {
    if (!window.tradingJournal?.funded) return;
    setIsUpdatingStatus(fa.id);
    try {
      await window.tradingJournal.funded.updateAccount(fa.id, { status: newStatus as any });
      if (activePhase) {
        await window.tradingJournal.funded.updatePhase(activePhase.id, { status: newStatus as any });
      }
      triggerGlobalRefresh();
    } catch (err) {
      console.error('Failed to update account status:', err);
    } finally {
      setIsUpdatingStatus(null);
    }
  };

  // Status Counts for Filter Bar
  const counts = {
    all: fundedAccounts.length,
    evaluation: fundedAccounts.filter(fa => {
      const activePhase = (fa.phases || [])[0];
      const s = normalizePropStatus(activePhase?.status || fa.status);
      return s === 'evaluation';
    }).length,
    phase1_passed: fundedAccounts.filter(fa => {
      const activePhase = (fa.phases || [])[0];
      const s = normalizePropStatus(activePhase?.status || fa.status);
      return s === 'phase1_passed';
    }).length,
    phase2_passed: fundedAccounts.filter(fa => {
      const activePhase = (fa.phases || [])[0];
      const s = normalizePropStatus(activePhase?.status || fa.status);
      return s === 'phase2_passed';
    }).length,
    live_funded: fundedAccounts.filter(fa => {
      const activePhase = (fa.phases || [])[0];
      const s = normalizePropStatus(activePhase?.status || fa.status);
      return s === 'live_funded';
    }).length,
    failed: fundedAccounts.filter(fa => {
      const activePhase = (fa.phases || [])[0];
      return isPropFailed(activePhase?.status || fa.status, activePhase?.is_rule_breached);
    }).length
  };

  // Filtered Accounts
  const filteredAccounts = fundedAccounts.filter(fa => {
    if (statusFilter === 'all') return true;
    const activePhase = (fa.phases || [])[0];
    const isFailed = isPropFailed(activePhase?.status || fa.status, activePhase?.is_rule_breached);
    if (statusFilter === 'failed') return isFailed;
    const norm = normalizePropStatus(activePhase?.status || fa.status);
    return norm === statusFilter;
  });

  // If user opened the dedicated analytics screen for a funded account
  if (activeAnalyticsAccount) {
    const currentAccount = fundedAccounts.find(a => a.id === activeAnalyticsAccount.account.id) || activeAnalyticsAccount.account;
    return (
      <FundedAccountAnalyticsView
        account={currentAccount}
        initialPhaseId={activeAnalyticsAccount.phaseId}
        onBack={() => setActiveAnalyticsAccount(null)}
      />
    );
  }

  return (
    <div className="page-body">
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.02em' }}>Funded Prop Accounts & Phase Dashboards</h1>
        </div>

        <button onClick={handleCreateAccount} className="btn btn-primary" style={{ fontSize: '13px', padding: '9px 18px', gap: '6px' }}>
          <Plus size={15} strokeWidth={2.5} />
          <span>Add Funded Account</span>
        </button>
      </div>

      {/* Filter Tabs Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        marginBottom: '20px',
        overflowX: 'auto',
        paddingBottom: '4px'
      }}>
        <button
          onClick={() => setStatusFilter('all')}
          style={{
            padding: '7px 14px',
            borderRadius: 'var(--radius-md)',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            border: statusFilter === 'all' ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)',
            background: statusFilter === 'all' ? 'var(--accent-primary-subtle)' : 'var(--bg-input)',
            color: statusFilter === 'all' ? 'var(--accent-primary)' : 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            transition: 'all 0.15s ease'
          }}
        >
          <span>All Accounts</span>
          <span style={{ fontSize: '11px', opacity: 0.8, background: 'rgba(255,255,255,0.1)', padding: '1px 6px', borderRadius: '10px' }}>
            {counts.all}
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('evaluation')}
          style={{
            padding: '7px 14px',
            borderRadius: 'var(--radius-md)',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            border: statusFilter === 'evaluation' ? '1px solid var(--warning)' : '1px solid var(--border-color)',
            background: statusFilter === 'evaluation' ? 'rgba(245, 158, 11, 0.14)' : 'var(--bg-input)',
            color: statusFilter === 'evaluation' ? 'var(--warning)' : 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            transition: 'all 0.15s ease'
          }}
        >
          <span>Evaluation</span>
          <span style={{ fontSize: '11px', opacity: 0.8, background: 'rgba(255,255,255,0.1)', padding: '1px 6px', borderRadius: '10px' }}>
            {counts.evaluation}
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('phase1_passed')}
          style={{
            padding: '7px 14px',
            borderRadius: 'var(--radius-md)',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            border: statusFilter === 'phase1_passed' ? '1px solid #10b981' : '1px solid var(--border-color)',
            background: statusFilter === 'phase1_passed' ? 'rgba(16, 185, 129, 0.14)' : 'var(--bg-input)',
            color: statusFilter === 'phase1_passed' ? '#10b981' : 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            transition: 'all 0.15s ease'
          }}
        >
          <span>Phase 1 Passed</span>
          <span style={{ fontSize: '11px', opacity: 0.8, background: 'rgba(255,255,255,0.1)', padding: '1px 6px', borderRadius: '10px' }}>
            {counts.phase1_passed}
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('phase2_passed')}
          style={{
            padding: '7px 14px',
            borderRadius: 'var(--radius-md)',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            border: statusFilter === 'phase2_passed' ? '1px solid #06b6d4' : '1px solid var(--border-color)',
            background: statusFilter === 'phase2_passed' ? 'rgba(6, 182, 212, 0.14)' : 'var(--bg-input)',
            color: statusFilter === 'phase2_passed' ? '#06b6d4' : 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            transition: 'all 0.15s ease'
          }}
        >
          <span>Phase 2 Passed</span>
          <span style={{ fontSize: '11px', opacity: 0.8, background: 'rgba(255,255,255,0.1)', padding: '1px 6px', borderRadius: '10px' }}>
            {counts.phase2_passed}
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('live_funded')}
          style={{
            padding: '7px 14px',
            borderRadius: 'var(--radius-md)',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            border: statusFilter === 'live_funded' ? '1px solid #8b5cf6' : '1px solid var(--border-color)',
            background: statusFilter === 'live_funded' ? 'rgba(139, 92, 246, 0.14)' : 'var(--bg-input)',
            color: statusFilter === 'live_funded' ? '#8b5cf6' : 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            transition: 'all 0.15s ease'
          }}
        >
          <span>Live Funded</span>
          <span style={{ fontSize: '11px', opacity: 0.8, background: 'rgba(255,255,255,0.1)', padding: '1px 6px', borderRadius: '10px' }}>
            {counts.live_funded}
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('failed')}
          style={{
            padding: '7px 14px',
            borderRadius: 'var(--radius-md)',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            border: statusFilter === 'failed' ? '1px solid var(--loss)' : '1px solid var(--border-color)',
            background: statusFilter === 'failed' ? 'rgba(239, 68, 68, 0.14)' : 'var(--bg-input)',
            color: statusFilter === 'failed' ? 'var(--loss)' : 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            transition: 'all 0.15s ease'
          }}
        >
          <XCircle size={13} color="var(--loss)" />
          <span>Failed Accounts</span>
          <span style={{
            fontSize: '11px',
            fontWeight: 800,
            background: 'var(--loss)',
            color: '#fff',
            padding: '1px 7px',
            borderRadius: '10px'
          }}>
            {counts.failed}
          </span>
        </button>
      </div>

      {/* Account Cards List */}
      {filteredAccounts.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredAccounts.map(fa => {
            const phases = fa.phases || [];
            const currentPhaseId = selectedPhaseMap[fa.id] || (phases.length > 0 ? phases[0].id : '');
            const activePhase = phases.find(p => p.id === currentPhaseId) || phases[0];
            const isWorkspaceActive = selectedTarget.type === 'phase' && activePhase && selectedTarget.phaseId === activePhase.id;

            // Phase / Account Status & Failed Logic
            const rawStatus = activePhase?.status || fa.status || 'evaluation';
            const statusConfig = getPropStatusConfig(rawStatus);
            const isFailed = isPropFailed(rawStatus, activePhase?.is_rule_breached);

            // Rule-based Balance Calculations
            const startingBalance = Number(activePhase?.starting_balance || activePhase?.account_size || fa.account_size || 100000);
            const netPnl = Number(activePhase?.net_pnl ?? 0);
            const currentBalance = activePhase?.current_balance ?? (startingBalance + netPnl);

            // Rules configured at account creation
            const profitTargetAmount = Number(activePhase?.profit_target_amount || (startingBalance * (activePhase?.profit_target_percent || 10) / 100));
            const targetBalance = startingBalance + profitTargetAmount;
            const profitRemaining = Math.max(0, targetBalance - currentBalance);
            const profitProgressPct = profitTargetAmount > 0 ? Math.min(100, Math.max(0, (netPnl / profitTargetAmount) * 100)) : 0;

            const maxOverallLoss = Number(activePhase?.max_overall_loss_amount || (startingBalance * (activePhase?.max_overall_loss_percent || 10) / 100));
            const maxLossFloorBalance = startingBalance - maxOverallLoss;
            const currentDrawdownFromStart = Math.max(0, startingBalance - currentBalance);
            const maxLossBufferRemaining = Math.max(0, currentBalance - maxLossFloorBalance);

            const maxDailyLoss = Number(activePhase?.max_daily_loss_amount || (startingBalance * (activePhase?.max_daily_loss_percent || 5) / 100));
            const dailyLossUsed = Number(activePhase?.daily_loss_used || 0);
            const dailyLossRemaining = Math.max(0, maxDailyLoss - dailyLossUsed);

            // Level Progress Gauge: Normalized between maxLossFloorBalance (0%), startingBalance (~50%), targetBalance (100%)
            const totalSpan = (targetBalance - maxLossFloorBalance) || 1;
            const currentPositionPct = Math.min(100, Math.max(0, ((currentBalance - maxLossFloorBalance) / totalSpan) * 100));
            const startingPositionPct = Math.min(100, Math.max(0, ((startingBalance - maxLossFloorBalance) / totalSpan) * 100));

            return (
              <div
                key={fa.id}
                className="card"
                style={{
                  padding: '14px 18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  border: isFailed
                    ? '1px solid rgba(239, 68, 68, 0.45)'
                    : isWorkspaceActive
                      ? '1px solid var(--accent-primary)'
                      : '1px solid var(--border-color)',
                  background: isFailed
                    ? 'linear-gradient(180deg, rgba(239, 68, 68, 0.04) 0%, var(--bg-card) 100%)'
                    : 'var(--bg-card)',
                  boxShadow: isFailed
                    ? '0 3px 14px rgba(239, 68, 68, 0.08)'
                    : isWorkspaceActive
                      ? '0 0 20px var(--accent-glow)'
                      : 'var(--shadow-sm)',
                  borderRadius: 'var(--radius-lg)',
                  transition: 'all 0.18s ease',
                  position: 'relative'
                }}
              >
                {/* Top Row: Account Brand, Prop firm, MT5 Live badge, Status Dropdown, and Phase Selector */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>

                  {/* Left: Shield Icon + Name + Prop Firm + Tags */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <div style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      background: isFailed
                        ? 'rgba(239, 68, 68, 0.12)'
                        : statusConfig.key === 'live_funded'
                          ? 'rgba(139, 92, 246, 0.12)'
                          : statusConfig.key.includes('passed')
                            ? 'rgba(16, 185, 129, 0.12)'
                            : 'rgba(245, 158, 11, 0.12)',
                      border: `1px solid ${isFailed ? 'rgba(239, 68, 68, 0.3)' : statusConfig.border}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: isFailed ? 'var(--loss)' : statusConfig.color,
                      flexShrink: 0
                    }}>
                      {isFailed ? <AlertOctagon size={17} strokeWidth={2.2} /> : <Shield size={17} strokeWidth={2.2} />}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <h2 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.01em' }}>
                          {fa.name}
                        </h2>

                        <span className="badge badge-amber" style={{ fontSize: '10px', padding: '2px 6px', fontWeight: 700 }}>
                          {fa.prop_firm_name}
                        </span>

                        {/* Status Tag Pill */}
                        <span
                          style={{
                            fontSize: '10px',
                            padding: '2px 7px',
                            fontWeight: 800,
                            borderRadius: '4px',
                            background: isFailed ? 'rgba(239, 68, 68, 0.16)' : statusConfig.bg,
                            color: isFailed ? 'var(--loss)' : statusConfig.color,
                            border: `1px solid ${isFailed ? 'rgba(239, 68, 68, 0.35)' : statusConfig.border}`,
                            letterSpacing: '0.03em',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px'
                          }}
                        >
                          {isFailed && <XCircle size={11} />}
                          {isFailed ? 'FAILED' : statusConfig.shortLabel}
                        </span>

                        {(fa.mt5_connection_id || fa.mt5_connection_name || activePhase?.mt5_connection_id) && (
                          <span className="badge badge-profit" style={{ fontSize: '10px', padding: '2px 6px', display: 'flex', alignItems: 'center', gap: '3px', fontWeight: 700 }}>
                            <Zap size={10} />
                            <span>MT5 LIVE</span>
                          </span>
                        )}

                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginLeft: '4px' }}>
                          Size: <strong className="mono" style={{ color: 'var(--text-secondary)' }}>${Number(fa.account_size || startingBalance).toLocaleString()} {fa.currency}</strong>
                          {fa.account_number && <span> • #{fa.account_number}</span>}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Interactive Status Dropdown & Phase Selector */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>

                    {/* Status Dropdown for All */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <label style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
                        Status:
                      </label>
                      <select
                        value={normalizePropStatus(rawStatus)}
                        disabled={isUpdatingStatus === fa.id}
                        onChange={(e) => handleQuickStatusChange(fa, activePhase, e.target.value)}
                        className="select"
                        style={{
                          fontSize: '11px',
                          fontWeight: 800,
                          padding: '4px 8px',
                          background: isFailed ? 'rgba(239, 68, 68, 0.1)' : 'var(--bg-input)',
                          borderColor: isFailed ? 'rgba(239, 68, 68, 0.4)' : 'var(--border-hover)',
                          color: isFailed ? 'var(--loss)' : statusConfig.color,
                          minWidth: '125px',
                          cursor: 'pointer'
                        }}
                      >
                        {PROP_STATUS_OPTIONS.map(opt => (
                          <option key={opt.key} value={opt.key}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Phase Selector (if multiple) */}
                    {phases.length > 0 && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <label style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
                          Phase:
                        </label>
                        <select
                          value={activePhase?.id || ''}
                          onChange={(e) => {
                            const newPhaseId = e.target.value;
                            setSelectedPhaseMap(prev => ({ ...prev, [fa.id]: newPhaseId }));
                            const chosen = phases.find(p => p.id === newPhaseId);
                            if (chosen && isWorkspaceActive) {
                              setSelectedTarget({ type: 'phase', phaseId: chosen.id, phase: chosen, fundedAccount: fa });
                            }
                          }}
                          className="select"
                          style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '4px 8px',
                            background: 'var(--bg-input)',
                            borderColor: 'var(--border-hover)',
                            minWidth: '135px'
                          }}
                        >
                          {phases.map(p => {
                            const isPhaseFail = isPropFailed(p.status, p.is_rule_breached);
                            return (
                              <option key={p.id} value={p.id}>
                                {p.name} {isPhaseFail ? '[FAILED]' : `(${p.phase_type.toUpperCase()})`}
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    )}
                  </div>
                </div>

                {/* Rule-Calibrated Balance & Safeguards Strip */}
                <div style={{
                  background: isFailed ? 'rgba(239, 68, 68, 0.04)' : 'var(--bg-input)',
                  border: isFailed ? '1px solid rgba(239, 68, 68, 0.18)' : '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '9px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}>
                  {/* Top Stats Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px' }}>

                    {/* 1. Live Balance */}
                    <div>
                      <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.04em' }}>
                        {isFailed ? 'Balance at Failure' : 'Current Balance'}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '2px', flexWrap: 'wrap' }}>
                        <strong className="mono" style={{ fontSize: '16px', fontWeight: 900, color: isFailed ? 'var(--loss)' : 'var(--text-primary)' }}>
                          ${Number(currentBalance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </strong>
                        <span style={{ fontSize: '11px', fontWeight: 800, color: netPnl >= 0 ? 'var(--profit)' : 'var(--loss)' }}>
                          {formatCurrency(netPnl)} ({formatPercent((netPnl / startingBalance) * 100)})
                        </span>
                      </div>
                    </div>

                    {/* 2. Profit Target Rule */}
                    <div>
                      <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.04em' }}>
                        Profit Target Balance
                      </div>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '2px', flexWrap: 'wrap' }}>
                        <strong className="mono" style={{ fontSize: '14px', fontWeight: 800, color: 'var(--profit)' }}>
                          ${Number(targetBalance).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </strong>
                        <span style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                          (${profitRemaining.toLocaleString()} to pass)
                        </span>
                      </div>
                    </div>

                    {/* 3. Max Overall Loss Floor Rule */}
                    <div>
                      <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.04em' }}>
                        Max Loss Floor Level
                      </div>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '2px', flexWrap: 'wrap' }}>
                        <strong className="mono" style={{ fontSize: '14px', fontWeight: 800, color: isFailed ? 'var(--loss)' : 'var(--warning)' }}>
                          ${Number(maxLossFloorBalance).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </strong>
                        <span style={{ fontSize: '10.5px', color: isFailed ? 'var(--loss)' : 'var(--text-secondary)' }}>
                          {isFailed ? 'Breached Floor' : `$${maxLossBufferRemaining.toLocaleString()} buffer`}
                        </span>
                      </div>
                    </div>

                    {/* 4. Daily Loss Limit */}
                    <div>
                      <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.04em' }}>
                        Daily Loss Safeguard
                      </div>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '2px', flexWrap: 'wrap' }}>
                        <strong className="mono" style={{ fontSize: '14px', fontWeight: 800, color: dailyLossUsed >= maxDailyLoss && maxDailyLoss > 0 ? 'var(--loss)' : 'var(--text-primary)' }}>
                          ${Number(maxDailyLoss).toLocaleString()}
                        </strong>
                        <span style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                          (${dailyLossRemaining.toLocaleString()} left)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Rule-Calibrated Balance Position Track */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '3px' }}>
                      <span style={{ color: 'var(--loss)' }}>Floor: ${maxLossFloorBalance.toLocaleString()}</span>
                      <span style={{ color: 'var(--text-secondary)' }}>Start: ${startingBalance.toLocaleString()}</span>
                      <span style={{ color: 'var(--profit)' }}>Target: ${targetBalance.toLocaleString()}</span>
                    </div>

                    <div style={{
                      height: '6px',
                      background: 'var(--bg-card)',
                      borderRadius: '4px',
                      position: 'relative',
                      overflow: 'hidden',
                      border: '1px solid var(--border-color)'
                    }}>
                      {/* Starting Line Marker */}
                      <div style={{
                        position: 'absolute',
                        left: `${startingPositionPct}%`,
                        top: 0,
                        bottom: 0,
                        width: '2px',
                        background: 'var(--text-muted)',
                        zIndex: 2,
                        opacity: 0.7
                      }} />

                      {/* Current Balance Bar */}
                      <div style={{
                        position: 'absolute',
                        left: 0,
                        width: `${currentPositionPct}%`,
                        top: 0,
                        bottom: 0,
                        background: isFailed
                          ? 'linear-gradient(90deg, #ef4444 0%, #dc2626 100%)'
                          : netPnl >= 0
                            ? 'linear-gradient(90deg, #10b981 0%, #059669 100%)'
                            : 'linear-gradient(90deg, #f59e0b 0%, #ef4444 100%)',
                        borderRadius: '4px',
                        transition: 'width 0.4s ease'
                      }} />
                    </div>
                  </div>

                  {/* Failure / Breach Notice Alert */}
                  {isFailed && (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '5px 10px',
                      background: 'rgba(239, 68, 68, 0.12)',
                      border: '1px solid rgba(239, 68, 68, 0.25)',
                      borderRadius: 'var(--radius-xs)',
                      color: 'var(--loss)',
                      fontSize: '11px',
                      fontWeight: 700
                    }}>
                      <AlertTriangle size={13} flexShrink={0} />
                      <span>
                        Account Failed: This account has breached the drawdown rules set during account setup.
                      </span>
                    </div>
                  )}
                </div>

                {/* Bottom Row: Select Workspace, Add Phase, Edit name, Delete symbol on Left, Analytics Button on Right */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: '8px',
                  gap: '8px',
                  flexWrap: 'wrap'
                }}>

                  {/* Left: Select Workspace, Add Phase, Edit Name, Delete Symbol */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    {activePhase && (
                      <button
                        onClick={() => setSelectedTarget({ type: 'phase', phaseId: activePhase.id, phase: activePhase, fundedAccount: fa })}
                        className={`btn ${isWorkspaceActive ? 'btn-primary' : 'btn-secondary'}`}
                        style={{ fontSize: '11.5px', padding: '4px 12px' }}
                      >
                        {isWorkspaceActive ? (
                          <>
                            <Check size={13} />
                            <span>Active Workspace</span>
                          </>
                        ) : (
                          <>
                            <span>Select Workspace</span>
                            <ArrowRight size={12} />
                          </>
                        )}
                      </button>
                    )}

                    <button
                      onClick={(e) => handleAddPhase(fa, e)}
                      className="btn btn-ghost"
                      style={{ padding: '4px 8px', color: 'var(--text-secondary)', fontSize: '11.5px', gap: '3px' }}
                      title="Add Phase to Account"
                    >
                      <Plus size={13} />
                      <span>Add Phase</span>
                    </button>

                    <button
                      onClick={(e) => handleEditAccount(fa, e)}
                      className="btn btn-ghost"
                      style={{ padding: '4px 8px', color: 'var(--text-secondary)', fontSize: '11.5px', gap: '3px' }}
                      title="Edit Account Details"
                    >
                      <Edit3 size={13} />
                      <span>Edit</span>
                    </button>

                    <button
                      onClick={(e) => handleDeleteAccount(fa.id, e)}
                      className="btn btn-ghost"
                      style={{ padding: '4px 8px', color: 'var(--loss)', fontSize: '11.5px', gap: '3px' }}
                      title="Delete Account"
                    >
                      <Trash2 size={13} />
                      <span>Delete</span>
                    </button>
                  </div>

                  {/* Right: View Analytics Button */}
                  <div>
                    <button
                      onClick={() => setActiveAnalyticsAccount({ account: fa, phaseId: activePhase?.id })}
                      className="btn btn-primary"
                      style={{
                        padding: '5px 13px',
                        fontSize: '11.5px',
                        gap: '5px',
                        fontWeight: 700
                      }}
                      title="Open full analytics and performance calendar for this funded account"
                    >
                      <BarChart3 size={14} />
                      <span>View Analytics</span>
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      ) : (
        <div className="card" style={{ textAlign: 'center', padding: '54px 24px' }}>
          <Shield size={40} color="var(--text-muted)" style={{ margin: '0 auto 14px auto' }} />
          <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '8px', color: 'var(--text-primary)' }}>
            {statusFilter === 'all' ? 'No Funded Accounts Configured' : `No ${statusFilter.replace('_', ' ').toUpperCase()} Accounts Found`}
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px', maxWidth: '440px', margin: '0 auto 20px auto' }}>
            Add your prop firm evaluation accounts (FTMO, FundedNext, Apex, etc.) to start tracking profit target thresholds, maximum drawdown limits, and daily loss safeguards.
          </p>
          <button onClick={handleCreateAccount} className="btn btn-primary" style={{ padding: '10px 22px' }}>
            <Plus size={15} strokeWidth={2.5} />
            <span>Create Funded Prop Account</span>
          </button>
        </div>
      )}

      {/* Account Container Modal */}
      {isAccountModalOpen && (
        <FundedAccountModal
          isOpen={isAccountModalOpen}
          onClose={() => setIsAccountModalOpen(false)}
          account={selectedAccount}
          onSaved={() => triggerGlobalRefresh()}
        />
      )}

      {/* Phase Modal */}
      {isPhaseModalOpen && (
        <FundedPhaseModal
          isOpen={isPhaseModalOpen}
          onClose={() => setIsPhaseModalOpen(false)}
          fundedAccountId={activeParentAccountId}
          phase={selectedPhase}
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

