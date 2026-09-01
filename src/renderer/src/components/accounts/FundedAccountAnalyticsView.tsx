import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, 
  Shield, 
  Plus, 
  Edit3, 
  Trash2, 
  Calendar as CalendarIcon, 
  TrendingUp, 
  TrendingDown, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  ArrowUpRight, 
  ArrowDownRight, 
  Target, 
  DollarSign, 
  ChevronLeft, 
  ChevronRight, 
  Activity, 
  Sparkles,
  Layers,
  BarChart3,
  Percent,
  Award,
  RefreshCw,
  Zap
} from 'lucide-react';
import { FundedAccount, FundedPhase, Trade, TradeFilters } from '../../types';
import { formatCurrency, formatPercent, formatDateTime, formatRMultiple } from '../../utils/formatters';
import { PROP_STATUS_OPTIONS, getPropStatusConfig, normalizePropStatus, isPropFailed } from '../../utils/propStatus';
import { PhaseRiskGauges } from './PhaseRiskGauges';
import { EquityChart } from '../charts/EquityChart';
import { TradeAddModal } from '../trades/TradeAddModal';
import { TradeReviewModal } from '../trades/TradeReviewModal';
import { FundedPhaseModal } from './FundedPhaseModal';
import { useAccount } from '../../context/AccountContext';

interface FundedAccountAnalyticsViewProps {
  account: FundedAccount;
  initialPhaseId?: string;
  onBack: () => void;
}

export const FundedAccountAnalyticsView: React.FC<FundedAccountAnalyticsViewProps> = ({
  account,
  initialPhaseId,
  onBack
}) => {
  const { globalRefreshKey, triggerGlobalRefresh, setSelectedTarget } = useAccount();

  const phases = account.phases || [];
  const [activePhaseId, setActivePhaseId] = useState<string>(initialPhaseId || (phases[0]?.id || ''));
  const activePhase = phases.find(p => p.id === activePhaseId) || phases[0];

  // Calendar State
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [dailyPnLMap, setDailyPnLMap] = useState<Map<string, { pnl: number; count: number; wins: number; losses: number }>>(new Map());
  const [phaseTrades, setPhaseTrades] = useState<Trade[]>([]);
  const [equityData, setEquityData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modals & MT5 Sync
  const [isTradeAddOpen, setIsTradeAddOpen] = useState(false);
  const [isPhaseModalOpen, setIsPhaseModalOpen] = useState(false);
  const [editingPhase, setEditingPhase] = useState<FundedPhase | null>(null);
  const [activeReviewTradeId, setActiveReviewTradeId] = useState<string | null>(null);
  const [isSyncingMT5, setIsSyncingMT5] = useState(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);

  const calYear = calendarDate.getFullYear();
  const calMonth = calendarDate.getMonth() + 1;

  // Real-time MT5 Sync Listener
  useEffect(() => {
    if (!window.tradingJournal?.mt5?.onTradesSynced) return;
    const unsubscribe = window.tradingJournal.mt5.onTradesSynced((data) => {
      console.log('[FundedAccountAnalyticsView] MT5 Realtime Sync Event received:', data);
      triggerGlobalRefresh();
    });
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!window.tradingJournal || !activePhase) return;

    const loadData = async () => {
      setIsLoading(true);
      try {
        const dateFrom = `${calYear}-${calMonth < 10 ? '0' + calMonth : calMonth}-01`;
        const nextMonth = calMonth === 12 ? 1 : calMonth + 1;
        const nextYear = calMonth === 12 ? calYear + 1 : calYear;
        const dateTo = `${nextYear}-${nextMonth < 10 ? '0' + nextMonth : nextMonth}-01`;

        const [dailyPnl, tradesRes, eqCurve] = await Promise.all([
          window.tradingJournal.trades.getDailyPnL({ fundedPhaseId: activePhase.id, dateFrom, dateTo }),
          window.tradingJournal.trades.getAll({ fundedPhaseId: activePhase.id, limit: 100, sortBy: 'close_time', sortOrder: 'DESC' }),
          window.tradingJournal.trades.getEquityCurve({ fundedPhaseId: activePhase.id })
        ]);

        const map = new Map<string, { pnl: number; count: number; wins: number; losses: number }>();
        dailyPnl.forEach(d => {
          map.set(d.date, d);
        });
        setDailyPnLMap(map);
        setPhaseTrades(tradesRes.trades);
        setEquityData(eqCurve);
      } catch (err) {
        console.error('Error loading funded phase analytics:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [activePhaseId, calYear, calMonth, globalRefreshKey]);

  // Today's Stats Calculation
  const todayStr = new Date().toISOString().substring(0, 10);
  const todayStats = dailyPnLMap.get(todayStr) || { pnl: 0, count: 0, wins: 0, losses: 0 };
  const isTodayProfitable = todayStats.pnl >= 0;

  // Calendar calculations
  const daysInMonth = new Date(calYear, calMonth, 0).getDate();
  const firstDayIndex = (new Date(calYear, calMonth - 1, 1).getDay() + 6) % 7; // Monday = 0

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrevMonth = () => {
    setCalendarDate(new Date(calYear, calMonth - 2, 1));
  };

  const handleNextMonth = () => {
    setCalendarDate(new Date(calYear, calMonth, 1));
  };

  // Phase Metrics
  const startingBalance = Number(activePhase?.starting_balance || activePhase?.account_size || account.account_size);
  const netPnl = Number(activePhase?.net_pnl || 0);
  const currentBalance = activePhase?.current_balance ?? (startingBalance + netPnl);
  const currentEquity = activePhase?.current_equity ?? currentBalance;
  const winRate = Number(activePhase?.win_rate || 0);
  const tradeCount = Number(activePhase?.total_trades || phaseTrades.length || 0);

  const winningTrades = phaseTrades.filter(t => t.net_pnl > 0);
  const losingTrades = phaseTrades.filter(t => t.net_pnl < 0);
  const grossProfit = winningTrades.reduce((sum, t) => sum + t.net_pnl, 0);
  const grossLoss = Math.abs(losingTrades.reduce((sum, t) => sum + t.net_pnl, 0));
  const profitFactor = grossLoss > 0 ? (grossProfit / grossLoss).toFixed(2) : (grossProfit > 0 ? '999.00' : '0.00');

  const handleSyncMT5 = async () => {
    if (isSyncingMT5 || !window.tradingJournal) return;
    setIsSyncingMT5(true);
    setSyncStatusMsg('Connecting to MT5 and fetching latest trades...');
    try {
      let connId = activePhase?.mt5_connection_id || account.mt5_connection_id;
      if (!connId) {
        const conns = await window.tradingJournal.mt5.getConnections();
        if (conns && conns.length > 0) {
          connId = conns[0].id;
        }
      }

      if (!connId) {
        setSyncStatusMsg('No MT5 connection configured for this funded account. Check Settings.');
        setTimeout(() => setSyncStatusMsg(null), 4000);
        return;
      }

      const res = await window.tradingJournal.mt5.syncNow(connId, undefined, activePhase?.id);
      if (res.status === 'SUCCESS') {
        setSyncStatusMsg(`✓ Sync Complete: ${res.trades_imported} new trades imported, ${res.duplicates_skipped} duplicates skipped.`);
      } else {
        setSyncStatusMsg(`Sync note: ${res.message || 'Completed'}`);
      }
      triggerGlobalRefresh();
    } catch (err: any) {
      setSyncStatusMsg(`Sync failed: ${err.message || 'Error communicating with MT5'}`);
    } finally {
      setIsSyncingMT5(false);
      setTimeout(() => setSyncStatusMsg(null), 5000);
    }
  };

  const handleScopePhase = () => {
    if (activePhase) {
      setSelectedTarget({ type: 'phase', phaseId: activePhase.id, phase: activePhase, fundedAccount: account });
    }
  };

  return (
    <div className="page-body" style={{ animation: 'fadeIn 0.25s ease-out' }}>
      {/* Top Breadcrumb Navigation */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button 
            onClick={onBack} 
            className="btn btn-secondary" 
            style={{ padding: '8px 14px', fontSize: '13px', gap: '6px' }}
          >
            <ArrowLeft size={16} />
            <span>Back to Funded Accounts</span>
          </button>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>/</span>
            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-secondary)' }}>{account.name}</span>
            <span className="badge badge-amber" style={{ fontSize: '10px' }}>{account.prop_firm_name}</span>
            {(activePhase?.mt5_connection_id || account.mt5_connection_id) && (
              <span className="badge badge-profit" style={{ fontSize: '10px', display: 'flex', alignItems: 'center', gap: '4px', padding: '2px 7px' }}>
                <Zap size={10} />
                <span>MT5 LIVE</span>
              </span>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {/* MT5 Sync Button */}
          <button
            onClick={handleSyncMT5}
            disabled={isSyncingMT5}
            className="btn btn-secondary"
            style={{ fontSize: '13px', padding: '8px 16px', gap: '7px', fontWeight: 700 }}
            title="Sync latest closed trades and evaluation metrics directly from MT5"
          >
            <RefreshCw size={14} className={isSyncingMT5 ? 'animate-spin' : ''} />
            <span>{isSyncingMT5 ? 'Syncing MT5...' : 'Sync MT5'}</span>
          </button>

          <button
            onClick={() => {
              handleScopePhase();
              setIsTradeAddOpen(true);
            }}
            className="btn btn-primary"
            style={{ fontSize: '13px', padding: '8px 16px', gap: '6px' }}
          >
            <Plus size={15} strokeWidth={2.5} />
            <span>Log Trade</span>
          </button>
        </div>
      </div>

      {/* MT5 Sync Status Message */}
      {syncStatusMsg && (
        <div style={{
          padding: '10px 16px',
          borderRadius: 'var(--radius-md)',
          background: syncStatusMsg.startsWith('✓') ? 'var(--profit-subtle)' : syncStatusMsg.startsWith('Sync failed') ? 'var(--loss-subtle)' : 'var(--bg-input)',
          border: `1px solid ${syncStatusMsg.startsWith('✓') ? 'rgba(34, 197, 94, 0.3)' : syncStatusMsg.startsWith('Sync failed') ? 'rgba(239, 68, 68, 0.3)' : 'var(--border-color)'}`,
          color: syncStatusMsg.startsWith('✓') ? 'var(--profit)' : syncStatusMsg.startsWith('Sync failed') ? 'var(--loss)' : 'var(--text-primary)',
          fontSize: '13px',
          fontWeight: 600,
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <Zap size={15} />
          <span>{syncStatusMsg}</span>
        </div>
      )}

      {/* Account Overview Header Banner */}
      <div className="card" style={{ padding: '22px 26px', marginBottom: '22px', background: 'linear-gradient(135deg, var(--bg-card) 0%, var(--bg-card-alt) 100%)', border: '1px solid var(--border-color)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '18px' }}>
          
          {/* Identity */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, var(--warning-subtle) 0%, transparent 100%)',
              border: '1px solid var(--warning-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--warning)',
              boxShadow: '0 4px 16px rgba(245, 158, 11, 0.15)'
            }}>
              <Shield size={26} strokeWidth={2.2} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h1 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
                  {account.name}
                </h1>
                <span className="badge badge-amber" style={{ fontSize: '11px', fontWeight: 800 }}>
                  {account.prop_firm_name}
                </span>
                <span className="badge badge-neutral" style={{ fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
                  SIZE: ${account.account_size.toLocaleString()} {account.currency}
                </span>

                {/* Status Badge */}
                {activePhase && (
                  <span 
                    style={{ 
                      fontSize: '11px', 
                      padding: '3px 8px', 
                      borderRadius: '6px',
                      fontWeight: 800,
                      background: isPropFailed(activePhase.status, activePhase.is_rule_breached) ? 'rgba(239, 68, 68, 0.16)' : getPropStatusConfig(activePhase.status).bg,
                      color: isPropFailed(activePhase.status, activePhase.is_rule_breached) ? 'var(--loss)' : getPropStatusConfig(activePhase.status).color,
                      border: `1px solid ${isPropFailed(activePhase.status, activePhase.is_rule_breached) ? 'rgba(239, 68, 68, 0.35)' : getPropStatusConfig(activePhase.status).border}`
                    }}
                  >
                    {isPropFailed(activePhase.status, activePhase.is_rule_breached) ? 'FAILED' : getPropStatusConfig(activePhase.status).shortLabel}
                  </span>
                )}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Evaluation Platform Dashboard · Real-time Rule Compliance & Calendar Metrics
              </div>
            </div>
          </div>

          {/* Key Metric Highlights & Quick Status Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            
            {/* Quick Status Changer */}
            {activePhase && (
              <div style={{ background: 'var(--bg-input)', padding: '8px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                <label style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.05em' }}>
                  Phase Status
                </label>
                <select
                  value={normalizePropStatus(activePhase.status)}
                  onChange={async (e) => {
                    const newStatus = e.target.value;
                    if (window.tradingJournal?.funded) {
                      await window.tradingJournal.funded.updatePhase(activePhase.id, { status: newStatus as any });
                      triggerGlobalRefresh();
                    }
                  }}
                  className="select"
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    padding: '4px 8px',
                    height: '28px',
                    color: isPropFailed(activePhase.status, activePhase.is_rule_breached) ? 'var(--loss)' : getPropStatusConfig(activePhase.status).color,
                    background: 'var(--bg-card)',
                    cursor: 'pointer'
                  }}
                >
                  {PROP_STATUS_OPTIONS.map(opt => (
                    <option key={opt.key} value={opt.key}>{opt.label}</option>
                  ))}
                </select>
              </div>
            )}

            <div style={{ background: 'var(--bg-input)', padding: '10px 16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.05em' }}>
                Current Balance
              </div>
              <div className="mono" style={{ fontSize: '18px', fontWeight: 800, color: 'var(--accent-primary)', marginTop: '2px' }}>
                ${Number(currentBalance).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </div>
            </div>

            <div style={{ background: 'var(--bg-input)', padding: '10px 16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.05em' }}>
                Phase Net P&L
              </div>
              <div className="mono" style={{ fontSize: '18px', fontWeight: 800, color: netPnl >= 0 ? 'var(--profit)' : 'var(--loss)', marginTop: '2px' }}>
                {formatCurrency(netPnl)}
              </div>
            </div>

            <div style={{ background: 'var(--bg-input)', padding: '10px 16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.05em' }}>
                Win Rate
              </div>
              <div className="mono" style={{ fontSize: '18px', fontWeight: 800, color: winRate >= 50 ? 'var(--profit)' : 'var(--warning)', marginTop: '2px' }}>
                {formatPercent(winRate)}
              </div>
            </div>
          </div>
        </div>

        {/* Phase Selector Tabs */}
        {phases.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border-subtle)', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em', marginRight: '6px' }}>
              Evaluation Phase:
            </span>
            {phases.map(p => {
              const isSelected = p.id === activePhase?.id;
              const isFail = isPropFailed(p.status, p.is_rule_breached);
              return (
                <button
                  key={p.id}
                  onClick={() => setActivePhaseId(p.id)}
                  className={`btn ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ 
                    fontSize: '12px', 
                    padding: '6px 14px',
                    border: isFail ? '1px solid rgba(239, 68, 68, 0.4)' : undefined,
                    color: isFail && !isSelected ? 'var(--loss)' : undefined
                  }}
                >
                  <Sparkles size={13} />
                  <span>{p.name}</span>
                  <span style={{ fontSize: '10px', opacity: 0.85, fontWeight: isFail ? 800 : 500 }}>
                    {isFail ? '[FAILED]' : `(${p.phase_type.toUpperCase()})`}
                  </span>
                </button>
              );
            })}

            <button
              onClick={() => {
                setEditingPhase(null);
                setIsPhaseModalOpen(true);
              }}
              className="btn btn-ghost"
              style={{ fontSize: '12px', padding: '6px 12px', color: 'var(--accent-primary)' }}
            >
              <Plus size={13} />
              <span>Add Phase</span>
            </button>
          </div>
        )}

        {/* Failure Banner if phase is failed */}
        {activePhase && isPropFailed(activePhase.status, activePhase.is_rule_breached) && (
          <div style={{
            marginTop: '14px',
            padding: '10px 14px',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: 'var(--loss)',
            fontSize: '12px',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <AlertTriangle size={16} />
            <span>This evaluation phase is marked as Failed or has breached the maximum drawdown loss limits.</span>
          </div>
        )}
      </div>

      {activePhase && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          
          {/* Prop Firm 4 Objectives / Risk Gauges */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h2 style={{ fontSize: '16px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em' }}>
                Evaluation Objectives & Risk Thresholds
              </h2>
              <button
                onClick={() => {
                  setEditingPhase(activePhase);
                  setIsPhaseModalOpen(true);
                }}
                className="btn btn-ghost"
                style={{ fontSize: '12px', padding: '4px 8px', color: 'var(--text-secondary)' }}
              >
                <Edit3 size={13} />
                <span>Edit Phase Rules</span>
              </button>
            </div>
            <PhaseRiskGauges phase={activePhase} />
          </div>

          {/* Interactive Trading Performance Calendar with Today's P&L Highlight */}
          <div className="card" style={{ padding: '22px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'var(--accent-primary-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-primary)'
                }}>
                  <CalendarIcon size={18} />
                </div>
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                    Trading Performance Calendar
                  </h3>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    Daily P&L distribution and trade frequency for {monthNames[calMonth - 1]} {calYear}
                  </span>
                </div>
              </div>

              {/* Month Navigation Controls */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button onClick={handlePrevMonth} className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '12px' }}>
                  <ChevronLeft size={14} />
                  <span>Prev</span>
                </button>
                <span style={{ fontSize: '13px', fontWeight: 800, minWidth: '130px', textAlign: 'center', color: 'var(--text-primary)' }}>
                  {monthNames[calMonth - 1]} {calYear}
                </span>
                <button onClick={handleNextMonth} className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '12px' }}>
                  <span>Next</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>

            {/* Today's Special Trading Status Card */}
            <div style={{
              background: isTodayProfitable ? 'var(--profit-subtle)' : 'var(--loss-subtle)',
              border: `1px solid ${isTodayProfitable ? 'var(--profit)' : 'var(--loss)'}`,
              borderRadius: 'var(--radius-md)',
              padding: '14px 18px',
              marginBottom: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: isTodayProfitable ? 'var(--profit)' : 'var(--loss)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff'
                }}>
                  {isTodayProfitable ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                </div>
                <div>
                  <div style={{ fontSize: '11px', textTransform: 'uppercase', fontWeight: 800, letterSpacing: '0.05em', color: isTodayProfitable ? 'var(--profit)' : 'var(--loss)' }}>
                    Today's Real-time Performance ({todayStr})
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {todayStats.count > 0 ? `${todayStats.count} Trades executed today (${todayStats.wins} Won · ${todayStats.losses} Lost)` : 'No trades executed today yet'}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800 }}>Today's Net P&L</div>
                  <div className="mono" style={{ fontSize: '17px', fontWeight: 800, color: isTodayProfitable ? 'var(--profit)' : 'var(--loss)' }}>
                    {formatCurrency(todayStats.pnl)}
                  </div>
                </div>
              </div>
            </div>

            {/* Monthly Calendar Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px' }}>
              {/* Day Headers (Mon - Sun) */}
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
                <div key={day} style={{ textAlign: 'center', fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', padding: '6px 0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {day}
                </div>
              ))}

              {/* Blank Offset Days */}
              {Array.from({ length: firstDayIndex }).map((_, idx) => (
                <div key={`blank-${idx}`} style={{ minHeight: '75px', background: 'transparent' }} />
              ))}

              {/* Days of Month */}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const dateKey = `${calYear}-${calMonth < 10 ? '0' + calMonth : calMonth}-${dayNum < 10 ? '0' + dayNum : dayNum}`;
                const stat = dailyPnLMap.get(dateKey);
                const isToday = dateKey === todayStr;
                const hasTrades = stat && stat.count > 0;
                const isDayProfitable = stat && stat.pnl >= 0;

                return (
                  <div
                    key={dateKey}
                    style={{
                      minHeight: '75px',
                      borderRadius: 'var(--radius-md)',
                      padding: '8px',
                      background: hasTrades 
                        ? (isDayProfitable ? 'var(--profit-subtle)' : 'var(--loss-subtle)') 
                        : 'var(--bg-input)',
                      border: isToday 
                        ? '2px solid var(--accent-primary)' 
                        : (hasTrades ? (isDayProfitable ? '1px solid rgba(16, 185, 129, 0.25)' : '1px solid rgba(239, 68, 68, 0.25)') : '1px solid var(--border-subtle)'),
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      position: 'relative',
                      boxShadow: isToday ? '0 0 12px var(--accent-glow)' : 'none',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span className="mono" style={{ 
                        fontSize: '12px', 
                        fontWeight: isToday ? 900 : 700, 
                        color: isToday ? 'var(--accent-primary)' : 'var(--text-secondary)'
                      }}>
                        {dayNum}
                      </span>
                      {isToday && (
                        <span style={{ fontSize: '9px', fontWeight: 800, color: 'var(--accent-primary)', textTransform: 'uppercase' }}>
                          TODAY
                        </span>
                      )}
                    </div>

                    {hasTrades ? (
                      <div style={{ marginTop: '4px' }}>
                        <div className="mono" style={{ 
                          fontSize: '12px', 
                          fontWeight: 800, 
                          color: isDayProfitable ? 'var(--profit)' : 'var(--loss)'
                        }}>
                          {formatCurrency(stat.pnl)}
                        </div>
                        <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          {stat.count} {stat.count === 1 ? 'trade' : 'trades'}
                        </div>
                      </div>
                    ) : (
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', opacity: 0.5 }}>
                        -
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Equity Curve Card */}
          <div className="card" style={{ padding: '22px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <TrendingUp size={18} color="var(--accent-primary)" />
                <h3 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                  Phase Cumulative Equity Curve
                </h3>
              </div>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                {equityData.length} Data Points
              </span>
            </div>
            <EquityChart data={equityData} height={240} />
          </div>

          {/* Recent Phase Trades Table */}
          <div className="card" style={{ padding: '22px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                Phase Executed Trades Log ({phaseTrades.length})
              </h3>
            </div>

            {phaseTrades.length > 0 ? (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Close Time</th>
                      <th>Symbol</th>
                      <th>Side</th>
                      <th>Lots</th>
                      <th>Entry</th>
                      <th>Exit</th>
                      <th>Net P&L</th>
                      <th>R Multiple</th>
                      <th>Review Status</th>
                      <th style={{ textAlign: 'right' }}>Journal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {phaseTrades.map(t => {
                      const isWin = t.net_pnl > 0;
                      const isReviewed = t.review_status === 'reviewed';
                      return (
                        <tr 
                          key={t.id}
                          onClick={() => setActiveReviewTradeId(t.id)}
                          style={{ cursor: 'pointer' }}
                        >
                          <td className="mono" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                            {formatDateTime(t.close_time)}
                          </td>
                          <td style={{ fontWeight: 800 }}>{t.symbol}</td>
                          <td>
                            <span className={`badge ${t.direction === 'BUY' ? 'badge-profit' : 'badge-loss'}`} style={{ fontSize: '10px' }}>
                              {t.direction === 'BUY' ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                              {t.direction}
                            </span>
                          </td>
                          <td className="mono">{t.manual_volume ?? t.volume}</td>
                          <td className="mono">{t.manual_entry_price ?? t.entry_price}</td>
                          <td className="mono">{t.manual_exit_price ?? t.exit_price}</td>
                          <td className="mono" style={{ fontWeight: 800, color: isWin ? 'var(--profit)' : 'var(--loss)' }}>
                            {formatCurrency(t.net_pnl)}
                          </td>
                          <td className="mono">
                            {t.r_multiple !== null && t.r_multiple !== undefined ? formatRMultiple(t.r_multiple) : '-'}
                          </td>
                          <td>
                            <span className={`badge ${isReviewed ? 'badge-blue' : 'badge-amber'}`} style={{ fontSize: '10px' }}>
                              {t.review_status}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveReviewTradeId(t.id);
                              }}
                              className="btn btn-ghost"
                              style={{ fontSize: '11px', padding: '4px 8px' }}
                            >
                              <span>{isReviewed ? 'Edit Review' : 'Add Review'}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-muted)', fontSize: '13px' }}>
                No trades logged for this evaluation phase yet.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Trade Add Modal */}
      {isTradeAddOpen && (
        <TradeAddModal
          isOpen={isTradeAddOpen}
          onClose={() => setIsTradeAddOpen(false)}
          onSaved={() => triggerGlobalRefresh()}
        />
      )}

      {/* Trade Review & Journal Modal */}
      {activeReviewTradeId && (
        <TradeReviewModal
          isOpen={Boolean(activeReviewTradeId)}
          onClose={() => setActiveReviewTradeId(null)}
          tradeId={activeReviewTradeId}
          onTradeSaved={() => triggerGlobalRefresh()}
        />
      )}

      {/* Phase Modal */}
      {isPhaseModalOpen && (
        <FundedPhaseModal
          isOpen={isPhaseModalOpen}
          onClose={() => setIsPhaseModalOpen(false)}
          fundedAccountId={account.id}
          phase={editingPhase}
          onSaved={() => triggerGlobalRefresh()}
        />
      )}
    </div>
  );
};
