import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, 
  Wallet, 
  Plus, 
  Calendar as CalendarIcon, 
  TrendingUp, 
  TrendingDown, 
  ArrowUpRight, 
  ArrowDownRight, 
  ChevronLeft, 
  ChevronRight, 
  RefreshCw,
  Search,
  X,
  Zap,
  BarChart3,
  Target,
  Clock,
  Calendar,
  AlertOctagon,
  Layers,
  Award,
  Activity,
  CheckCircle2,
  Percent
} from 'lucide-react';
import { PersonalAccount, Trade, TradeOverviewStats } from '../../types';
import { formatCurrency, formatPercent, formatDateTime, formatRMultiple } from '../../utils/formatters';
import { EquityChart } from '../charts/EquityChart';
import { TradeAddModal } from '../trades/TradeAddModal';
import { TradeReviewModal } from '../trades/TradeReviewModal';
import { useAccount } from '../../context/AccountContext';

interface PersonalAccountAnalyticsViewProps {
  account: PersonalAccount;
  onBack: () => void;
}

export const PersonalAccountAnalyticsView: React.FC<PersonalAccountAnalyticsViewProps> = ({
  account,
  onBack
}) => {
  const { globalRefreshKey, triggerGlobalRefresh, setSelectedTarget } = useAccount();

  // Active View Tab
  const [activeTab, setActiveTab] = useState<'overview' | 'edge' | 'equity' | 'trades'>('overview');
  const [activeEdgeSubTab, setActiveEdgeSubTab] = useState<'symbols' | 'direction' | 'sessions' | 'day_of_week' | 'mistakes'>('symbols');

  // Calendar State
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [dailyPnLMap, setDailyPnLMap] = useState<Map<string, { pnl: number; count: number; wins: number; losses: number }>>(new Map());
  const [accountTrades, setAccountTrades] = useState<Trade[]>([]);
  const [equityData, setEquityData] = useState<any[]>([]);
  const [overviewStats, setOverviewStats] = useState<TradeOverviewStats | null>(null);
  
  // Edge Stats State (Scoped strictly to account.id)
  const [symbolStats, setSymbolStats] = useState<any[]>([]);
  const [directionStats, setDirectionStats] = useState<any>({ BUY: null, SELL: null });
  const [sessionStats, setSessionStats] = useState<any[]>([]);
  const [dayStats, setDayStats] = useState<any[]>([]);
  const [mistakeStats, setMistakeStats] = useState<any[]>([]);

  const [isLoading, setIsLoading] = useState(true);

  // Day filter from calendar click
  const [selectedDayFilter, setSelectedDayFilter] = useState<string | null>(null);

  // Search & Filter State for Trade Logs
  const [searchQuery, setSearchQuery] = useState('');
  const [winLossFilter, setWinLossFilter] = useState<'ALL' | 'WIN' | 'LOSS' | 'UNREVIEWED'>('ALL');

  // MT5 Manual Sync State
  const [isSyncingMT5, setIsSyncingMT5] = useState(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);

  // Modals
  const [isTradeAddOpen, setIsTradeAddOpen] = useState(false);
  const [activeReviewTradeId, setActiveReviewTradeId] = useState<string | null>(null);

  const calYear = calendarDate.getFullYear();
  const calMonth = calendarDate.getMonth() + 1;

  // Real-time listener for incoming MT5 sync events
  useEffect(() => {
    if (!window.tradingJournal?.mt5?.onTradesSynced) return;
    const unsubscribe = window.tradingJournal.mt5.onTradesSynced((data) => {
      console.log('[PersonalAccount] MT5 Realtime Sync Event received:', data);
      triggerGlobalRefresh();
    });
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Fetch Calendar, Chart, Edge Analytics, and Trades data strictly for this personal account
  useEffect(() => {
    if (!window.tradingJournal) return;

    const loadData = async () => {
      setIsLoading(true);
      try {
        const dateFrom = `${calYear}-${calMonth < 10 ? '0' + calMonth : calMonth}-01`;
        const lastDay = new Date(calYear, calMonth, 0).getDate();
        const dateTo = `${calYear}-${calMonth < 10 ? '0' + calMonth : calMonth}-${lastDay < 10 ? '0' + lastDay : lastDay}`;

        const [
          dailyPnl, 
          tradesRes, 
          eqCurve, 
          ovStats,
          symbols,
          directions,
          sessions,
          days,
          mistakes
        ] = await Promise.all([
          window.tradingJournal.trades.getDailyPnL({ accountId: account.id, dateFrom, dateTo }),
          window.tradingJournal.trades.getAll({ accountId: account.id, limit: 500, sortBy: 'close_time', sortOrder: 'DESC' }),
          (window.tradingJournal.trades.getEquityCurve || (window.tradingJournal as any).analytics?.getEquityCurve)({ accountId: account.id }),
          window.tradingJournal.trades.getOverviewStats({ accountId: account.id }),
          window.tradingJournal.trades.getSymbolStats({ accountId: account.id }),
          window.tradingJournal.trades.getDirectionStats({ accountId: account.id }),
          window.tradingJournal.trades.getSessionStats({ accountId: account.id }),
          window.tradingJournal.trades.getDayOfWeekStats({ accountId: account.id }),
          window.tradingJournal.trades.getMistakeStats({ accountId: account.id })
        ]);

        const map = new Map<string, { pnl: number; count: number; wins: number; losses: number }>();
        if (Array.isArray(dailyPnl)) {
          dailyPnl.forEach(d => {
            const cleanDate = (d.date || '').replace(/\./g, '-');
            map.set(cleanDate, d);
          });
        }
        setDailyPnLMap(map);
        setAccountTrades(tradesRes?.trades || []);
        setEquityData(Array.isArray(eqCurve) ? eqCurve : []);
        setOverviewStats(ovStats);
        setSymbolStats(symbols || []);
        setDirectionStats(directions || { BUY: null, SELL: null });
        setSessionStats(sessions || []);
        setDayStats(days || []);
        setMistakeStats(mistakes || []);
      } catch (err) {
        console.error('Error loading personal account analytics:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [account.id, calYear, calMonth, globalRefreshKey]);

  // Today's Stats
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
    setSelectedDayFilter(null);
    setCalendarDate(new Date(calYear, calMonth - 2, 1));
  };

  const handleNextMonth = () => {
    setSelectedDayFilter(null);
    setCalendarDate(new Date(calYear, calMonth, 1));
  };

  const handleDayClick = (dateKey: string) => {
    if (selectedDayFilter === dateKey) {
      setSelectedDayFilter(null); // toggle off
    } else {
      setSelectedDayFilter(dateKey);
    }
  };

  // Sync MT5 Trigger
  const handleSyncMT5 = async () => {
    if (isSyncingMT5 || !window.tradingJournal) return;
    setIsSyncingMT5(true);
    setSyncStatusMsg('Connecting to MT5 and fetching latest trades for this account...');
    try {
      let connId = account.mt5_connection_id;
      if (!connId && window.tradingJournal?.mt5?.getConnections) {
        const conns = await window.tradingJournal.mt5.getConnections();
        if (conns && conns.length > 0) {
          const matched = conns.find(c => 
            (account.account_number && c.account_number === account.account_number) ||
            (!c.name.toLowerCase().includes('funded') && !c.broker?.toLowerCase().includes('funded'))
          );
          if (matched) connId = matched.id;
        }
      }

      if (!connId) {
        setSyncStatusMsg('No MT5 connection linked to this personal account. Configure MT5 in Settings.');
        setTimeout(() => setSyncStatusMsg(null), 5000);
        return;
      }

      const res = await window.tradingJournal.mt5.syncNow(connId, account.id);
      if (res.status === 'SUCCESS') {
        setSyncStatusMsg(`✓ Sync Complete: ${res.trades_imported} new trades imported, ${res.duplicates_skipped} duplicates skipped.`);
      } else {
        setSyncStatusMsg(`Sync note: ${res.message || 'Sync completed'}`);
      }
      triggerGlobalRefresh();
    } catch (err: any) {
      setSyncStatusMsg(`Sync failed: ${err.message || 'Error communicating with MT5'}`);
    } finally {
      setIsSyncingMT5(false);
      setTimeout(() => setSyncStatusMsg(null), 6000);
    }
  };

  // Account Metrics (Computed strictly from this account's trades)
  const startingBalance = Number(account.initial_balance || 0);
  const netPnl = overviewStats ? overviewStats.net_pnl : Number(account.net_pnl || 0);
  const currentBalance = Number(account.current_balance ?? (startingBalance + netPnl));
  const winRate = overviewStats ? overviewStats.win_rate : Number(account.win_rate || 0);
  const tradeCount = overviewStats ? overviewStats.total_trades : Number(account.trade_count || accountTrades.length || 0);
  const profitFactor = overviewStats ? overviewStats.profit_factor : 0;
  const avgWin = overviewStats?.avg_win || 0;
  const avgLoss = overviewStats?.avg_loss || 0;
  const expectancy = overviewStats?.expectancy || 0;
  const maxDrawdown = overviewStats?.max_drawdown || 0;

  // Filtered trades for table display
  const filteredTrades = accountTrades.filter(t => {
    const tradeDate = (t.close_time || '').replace(/\./g, '-').substring(0, 10);
    
    // Calendar Day Filter
    if (selectedDayFilter && tradeDate !== selectedDayFilter) {
      return false;
    }

    // Win/Loss Filter
    if (winLossFilter === 'WIN' && t.net_pnl <= 0) return false;
    if (winLossFilter === 'LOSS' && t.net_pnl >= 0) return false;
    if (winLossFilter === 'UNREVIEWED' && t.review_status === 'reviewed') return false;

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const symbolMatch = t.symbol.toLowerCase().includes(q);
      const notesMatch = (t.notes || '').toLowerCase().includes(q);
      const setupMatch = (t.setup || '').toLowerCase().includes(q);
      const commentMatch = (t.mt5_comment || '').toLowerCase().includes(q);
      if (!symbolMatch && !notesMatch && !setupMatch && !commentMatch) return false;
    }

    return true;
  });

  const isMT5Linked = Boolean(account.mt5_connection_id || account.account_number);

  return (
    <div className="page-body" style={{ animation: 'fadeIn 0.25s ease-out' }}>
      {/* Top Breadcrumb Navigation & Action Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button 
            onClick={onBack} 
            className="btn btn-secondary" 
            style={{ padding: '8px 14px', fontSize: '13px', gap: '6px' }}
          >
            <ArrowLeft size={16} />
            <span>Back to Personal Accounts</span>
          </button>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>/</span>
            <span style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>{account.name}</span>
            {account.broker && <span className="badge badge-neutral" style={{ fontSize: '11px', fontWeight: 700 }}>{account.broker}</span>}
            {isMT5Linked ? (
              <span className="badge badge-profit" style={{ fontSize: '11px', fontWeight: 800, padding: '2px 8px', letterSpacing: '0.03em', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--profit)', display: 'inline-block' }} />
                MT5 LIVE {account.account_number ? `#${account.account_number}` : ''}
              </span>
            ) : (
              <span className="badge badge-neutral" style={{ fontSize: '11px' }}>
                Manual Journal
              </span>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {/* Set as Active Workspace */}
          <button
            onClick={() => setSelectedTarget({ type: 'personal', accountId: account.id, account })}
            className="btn btn-secondary"
            style={{ fontSize: '13px', padding: '8px 14px', gap: '6px' }}
            title="Set this account as the global active workspace"
          >
            <Activity size={14} />
            <span>Set Active Workspace</span>
          </button>

          {/* MT5 Sync Button */}
          <button
            onClick={handleSyncMT5}
            disabled={isSyncingMT5}
            className="btn btn-secondary"
            style={{ fontSize: '13px', padding: '8px 16px', gap: '7px', fontWeight: 700 }}
            title="Sync latest closed trades and balance directly from MetaTrader 5"
          >
            <RefreshCw size={14} className={isSyncingMT5 ? 'animate-spin' : ''} />
            <span>{isSyncingMT5 ? 'Syncing MT5...' : 'Sync MT5'}</span>
          </button>

          {/* Log Trade Button */}
          <button
            onClick={() => {
              setSelectedTarget({ type: 'personal', accountId: account.id, account });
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

      {/* Sync Status Banner notification */}
      {syncStatusMsg && (
        <div style={{
          background: syncStatusMsg.includes('failed') ? 'var(--loss-subtle)' : 'var(--profit-subtle)',
          border: `1px solid ${syncStatusMsg.includes('failed') ? 'var(--loss)' : 'var(--profit)'}`,
          color: syncStatusMsg.includes('failed') ? 'var(--loss)' : 'var(--profit)',
          borderRadius: 'var(--radius-md)',
          padding: '10px 16px',
          marginBottom: '16px',
          fontSize: '13px',
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <Zap size={16} />
          <span>{syncStatusMsg}</span>
        </div>
      )}

      {/* Account Overview Header Banner */}
      <div className="card" style={{ padding: '22px 26px', marginBottom: '22px', background: 'linear-gradient(135deg, var(--bg-card) 0%, var(--bg-card-alt) 100%)', border: '1px solid var(--border-color)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '18px' }}>
          
          {/* Account Identity & MT5 Connection Badge */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{
              width: '50px',
              height: '50px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, var(--accent-primary-subtle) 0%, transparent 100%)',
              border: '1px solid var(--border-hover)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-primary)',
              boxShadow: '0 4px 16px var(--accent-glow)'
            }}>
              <Wallet size={26} strokeWidth={2.2} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <h1 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
                  {account.name}
                </h1>
                {account.broker && (
                  <span className="badge badge-neutral" style={{ fontSize: '11px', fontWeight: 700 }}>
                    {account.broker}
                  </span>
                )}
                {account.account_number && (
                  <span className="badge badge-blue" style={{ fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
                    MT5 LOGIN #{account.account_number}
                  </span>
                )}
                <span className="badge badge-neutral" style={{ fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
                  {account.currency}
                </span>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Dedicated MT5 Account Analytics · Total <strong>{tradeCount}</strong> trades exclusively for this account {account.last_sync_time ? `· Last MT5 Sync: ${formatDateTime(account.last_sync_time)}` : ''}
              </div>
            </div>
          </div>

          {/* Key Metric Highlights */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ background: 'var(--bg-input)', padding: '10px 16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.05em' }}>
                Current Balance
              </div>
              <div className="mono" style={{ fontSize: '18px', fontWeight: 800, color: 'var(--accent-primary)', marginTop: '2px' }}>
                ${Number(currentBalance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>

            <div style={{ background: 'var(--bg-input)', padding: '10px 16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.05em' }}>
                Net P&L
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

            <div style={{ background: 'var(--bg-input)', padding: '10px 16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.05em' }}>
                Profit Factor
              </div>
              <div className="mono" style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px' }}>
                {profitFactor}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Account Navigation Tabs */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '6px',
        marginBottom: '20px',
        background: 'var(--bg-input)',
        padding: '5px',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-color)',
        width: 'fit-content'
      }}>
        {[
          { id: 'overview', label: 'Overview & Calendar', icon: CalendarIcon },
          { id: 'edge', label: 'MT5 Edge Analytics', icon: BarChart3 },
          { id: 'equity', label: 'Equity Curve', icon: TrendingUp },
          { id: 'trades', label: `Trade Logs (${accountTrades.length})`, icon: Layers }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`btn ${isActive ? 'btn-primary' : 'btn-ghost'}`}
              style={{
                fontSize: '12px',
                padding: '7px 16px',
                borderRadius: 'var(--radius-md)'
              }}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Overview & Monthly Calendar */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          
          {/* Performance Stats Cards Grid */}
          <div className="grid-cols-4" style={{ gap: '14px' }}>
            <div className="card" style={{ padding: '16px 20px' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 800 }}>Average Win</div>
              <div className="mono" style={{ fontSize: '18px', fontWeight: 800, color: 'var(--profit)', marginTop: '4px' }}>
                +{formatCurrency(avgWin)}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>{overviewStats?.winning_trades || 0} winning trades</div>
            </div>

            <div className="card" style={{ padding: '16px 20px' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 800 }}>Average Loss</div>
              <div className="mono" style={{ fontSize: '18px', fontWeight: 800, color: 'var(--loss)', marginTop: '4px' }}>
                -{formatCurrency(avgLoss)}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>{overviewStats?.losing_trades || 0} losing trades</div>
            </div>

            <div className="card" style={{ padding: '16px 20px' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 800 }}>Trade Expectancy</div>
              <div className="mono" style={{ fontSize: '18px', fontWeight: 800, color: expectancy >= 0 ? 'var(--profit)' : 'var(--loss)', marginTop: '4px' }}>
                {formatCurrency(expectancy)} / trade
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>Statistical edge per trade</div>
            </div>

            <div className="card" style={{ padding: '16px 20px' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 800 }}>Max Drawdown</div>
              <div className="mono" style={{ fontSize: '18px', fontWeight: 800, color: 'var(--loss)', marginTop: '4px' }}>
                {formatCurrency(maxDrawdown)}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>Peak to trough drawdown</div>
            </div>
          </div>

          {/* Interactive Trading Performance Calendar */}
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
                    Account Trading Calendar
                  </h3>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    Daily execution history for MT5 account #{account.account_number || account.name} · {monthNames[calMonth - 1]} {calYear}
                  </span>
                </div>
              </div>

              {/* Month Navigation Controls & Reset Filter */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {selectedDayFilter && (
                  <button 
                    onClick={() => setSelectedDayFilter(null)} 
                    className="btn btn-ghost" 
                    style={{ fontSize: '11px', padding: '5px 9px', color: 'var(--accent-primary)', gap: '4px' }}
                  >
                    <X size={13} />
                    <span>Clear Day Filter</span>
                  </button>
                )}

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

            {/* Today's Performance Card */}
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
                    Today's Execution ({todayStr})
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {todayStats.count > 0 ? `${todayStats.count} Trades executed today (${todayStats.wins} Won · ${todayStats.losses} Lost)` : 'No trades executed on this account today'}
                  </div>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 800 }}>Today's Net P&L</div>
                <div className="mono" style={{ fontSize: '17px', fontWeight: 800, color: isTodayProfitable ? 'var(--profit)' : 'var(--loss)' }}>
                  {formatCurrency(todayStats.pnl)}
                </div>
              </div>
            </div>

            {/* Monthly Calendar Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px' }}>
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
                <div key={day} style={{ textAlign: 'center', fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', padding: '6px 0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {day}
                </div>
              ))}

              {Array.from({ length: firstDayIndex }).map((_, idx) => (
                <div key={`blank-${idx}`} style={{ minHeight: '75px', background: 'transparent' }} />
              ))}

              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const dateKey = `${calYear}-${calMonth < 10 ? '0' + calMonth : calMonth}-${dayNum < 10 ? '0' + dayNum : dayNum}`;
                const stat = dailyPnLMap.get(dateKey);
                const isToday = dateKey === todayStr;
                const isSelected = selectedDayFilter === dateKey;
                const hasTrades = stat && stat.count > 0;
                const isDayProfitable = stat && stat.pnl >= 0;

                return (
                  <div
                    key={dateKey}
                    onClick={() => hasTrades && handleDayClick(dateKey)}
                    style={{
                      minHeight: '75px',
                      borderRadius: 'var(--radius-md)',
                      padding: '8px',
                      cursor: hasTrades ? 'pointer' : 'default',
                      background: isSelected 
                        ? (isDayProfitable ? 'rgba(16, 185, 129, 0.22)' : 'rgba(239, 68, 68, 0.22)')
                        : hasTrades 
                          ? (isDayProfitable ? 'var(--profit-subtle)' : 'var(--loss-subtle)') 
                          : 'var(--bg-input)',
                      border: isSelected
                        ? '2px solid var(--accent-primary)'
                        : isToday 
                          ? '2px solid var(--accent-primary)' 
                          : (hasTrades ? (isDayProfitable ? '1px solid rgba(16, 185, 129, 0.28)' : '1px solid rgba(239, 68, 68, 0.28)') : '1px solid var(--border-subtle)'),
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      position: 'relative',
                      boxShadow: isSelected ? '0 0 16px var(--accent-glow)' : (isToday ? '0 0 10px var(--accent-glow)' : 'none'),
                      transform: isSelected ? 'scale(1.02)' : 'none',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span className="mono" style={{ 
                        fontSize: '12px', 
                        fontWeight: isSelected || isToday ? 900 : 700, 
                        color: isSelected ? 'var(--accent-primary)' : isToday ? 'var(--accent-primary)' : 'var(--text-secondary)'
                      }}>
                        {dayNum}
                      </span>
                      {isToday && (
                        <span style={{ fontSize: '9px', fontWeight: 800, color: 'var(--accent-primary)', textTransform: 'uppercase' }}>
                          TODAY
                        </span>
                      )}
                      {isSelected && !isToday && (
                        <span style={{ fontSize: '9px', fontWeight: 800, color: 'var(--accent-primary)', textTransform: 'uppercase' }}>
                          FILTERED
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
                        <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px', display: 'flex', justifyContent: 'space-between' }}>
                          <span>{stat.count} {stat.count === 1 ? 'trade' : 'trades'}</span>
                          <span style={{ fontWeight: 700 }}>{stat.wins}W/{stat.losses}L</span>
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
        </div>
      )}

      {/* Tab 2: MT5 Edge Analytics (Scoped strictly to this personal account) */}
      {activeTab === 'edge' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Sub-tab Navigation */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[
              { id: 'symbols', label: 'Symbols & Pairs', icon: BarChart3 },
              { id: 'direction', label: 'Long vs Short (Side)', icon: ArrowUpRight },
              { id: 'sessions', label: 'Trading Sessions', icon: Clock },
              { id: 'day_of_week', label: 'Day of Week', icon: Calendar },
              { id: 'mistakes', label: 'Mistakes Cost Matrix', icon: AlertOctagon },
            ].map(sub => {
              const Icon = sub.icon;
              const isSelected = activeEdgeSubTab === sub.id;
              return (
                <button
                  key={sub.id}
                  onClick={() => setActiveEdgeSubTab(sub.id as any)}
                  className={`btn ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '12px', padding: '6px 14px' }}
                >
                  <Icon size={14} />
                  <span>{sub.label}</span>
                </button>
              );
            })}
          </div>

          {/* SubTab: Symbols Breakdown */}
          {activeEdgeSubTab === 'symbols' && (
            <div className="card" style={{ padding: '22px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 800, marginBottom: '16px' }}>
                Symbol Performance Breakdown ({account.name})
              </h3>
              {symbolStats.length > 0 ? (
                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Symbol</th>
                        <th>Trades</th>
                        <th>Win Rate</th>
                        <th>Wins / Losses</th>
                        <th>Avg P&L</th>
                        <th>Avg R</th>
                        <th style={{ textAlign: 'right' }}>Net P&L</th>
                      </tr>
                    </thead>
                    <tbody>
                      {symbolStats.map(s => (
                        <tr key={s.symbol}>
                          <td style={{ fontWeight: 800 }}>{s.symbol}</td>
                          <td className="mono">{s.trade_count}</td>
                          <td>
                            <span className="mono" style={{ fontWeight: 700, color: s.win_rate >= 50 ? 'var(--profit)' : 'var(--warning)' }}>
                              {formatPercent(s.win_rate)}
                            </span>
                          </td>
                          <td className="mono">{s.wins}W / {s.losses}L</td>
                          <td className="mono" style={{ color: s.avg_pnl >= 0 ? 'var(--profit)' : 'var(--loss)' }}>
                            {formatCurrency(s.avg_pnl)}
                          </td>
                          <td className="mono">{s.avg_r ? formatRMultiple(s.avg_r) : '-'}</td>
                          <td className="mono" style={{ textAlign: 'right', fontWeight: 800, color: s.net_pnl >= 0 ? 'var(--profit)' : 'var(--loss)' }}>
                            {formatCurrency(s.net_pnl)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                  No symbol execution data for this account yet.
                </div>
              )}
            </div>
          )}

          {/* SubTab: Direction Breakdown */}
          {activeEdgeSubTab === 'direction' && (
            <div className="grid-cols-2" style={{ gap: '16px' }}>
              {/* Long / Buy */}
              <div className="card" style={{ padding: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                  <ArrowUpRight size={20} color="var(--profit)" />
                  <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0 }}>Long (BUY) Trades</h3>
                </div>
                {directionStats.BUY ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '8px' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Total Trades</span>
                      <strong className="mono">{directionStats.BUY.trade_count}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '8px' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Win Rate</span>
                      <strong className="mono" style={{ color: directionStats.BUY.win_rate >= 50 ? 'var(--profit)' : 'var(--warning)' }}>
                        {formatPercent(directionStats.BUY.win_rate)}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '8px' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Profit Factor</span>
                      <strong className="mono">{directionStats.BUY.profit_factor}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Net P&L</span>
                      <strong className="mono" style={{ color: directionStats.BUY.net_pnl >= 0 ? 'var(--profit)' : 'var(--loss)', fontSize: '16px' }}>
                        {formatCurrency(directionStats.BUY.net_pnl)}
                      </strong>
                    </div>
                  </div>
                ) : (
                  <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>No BUY trades recorded</div>
                )}
              </div>

              {/* Short / Sell */}
              <div className="card" style={{ padding: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                  <ArrowDownRight size={20} color="var(--loss)" />
                  <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0 }}>Short (SELL) Trades</h3>
                </div>
                {directionStats.SELL ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '8px' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Total Trades</span>
                      <strong className="mono">{directionStats.SELL.trade_count}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '8px' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Win Rate</span>
                      <strong className="mono" style={{ color: directionStats.SELL.win_rate >= 50 ? 'var(--profit)' : 'var(--warning)' }}>
                        {formatPercent(directionStats.SELL.win_rate)}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '8px' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Profit Factor</span>
                      <strong className="mono">{directionStats.SELL.profit_factor}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Net P&L</span>
                      <strong className="mono" style={{ color: directionStats.SELL.net_pnl >= 0 ? 'var(--profit)' : 'var(--loss)', fontSize: '16px' }}>
                        {formatCurrency(directionStats.SELL.net_pnl)}
                      </strong>
                    </div>
                  </div>
                ) : (
                  <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>No SELL trades recorded</div>
                )}
              </div>
            </div>
          )}

          {/* SubTab: Session Breakdown */}
          {activeEdgeSubTab === 'sessions' && (
            <div className="card" style={{ padding: '22px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 800, marginBottom: '16px' }}>
                Trading Session Performance ({account.name})
              </h3>
              {sessionStats.length > 0 ? (
                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Session</th>
                        <th>Trades</th>
                        <th>Win Rate</th>
                        <th>Wins / Losses</th>
                        <th>Avg R</th>
                        <th style={{ textAlign: 'right' }}>Net P&L</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sessionStats.map(s => (
                        <tr key={s.session}>
                          <td style={{ fontWeight: 800 }}>{s.session}</td>
                          <td className="mono">{s.trade_count}</td>
                          <td className="mono" style={{ color: s.win_rate >= 50 ? 'var(--profit)' : 'var(--warning)', fontWeight: 700 }}>
                            {formatPercent(s.win_rate)}
                          </td>
                          <td className="mono">{s.wins}W / {s.losses}L</td>
                          <td className="mono">{s.avg_r ? formatRMultiple(s.avg_r) : '-'}</td>
                          <td className="mono" style={{ textAlign: 'right', fontWeight: 800, color: s.net_pnl >= 0 ? 'var(--profit)' : 'var(--loss)' }}>
                            {formatCurrency(s.net_pnl)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                  No session data recorded for this account.
                </div>
              )}
            </div>
          )}

          {/* SubTab: Day of Week */}
          {activeEdgeSubTab === 'day_of_week' && (
            <div className="card" style={{ padding: '22px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 800, marginBottom: '16px' }}>
                Day of Week Distribution ({account.name})
              </h3>
              {dayStats.length > 0 ? (
                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Day</th>
                        <th>Trades</th>
                        <th>Win Rate</th>
                        <th>Avg R</th>
                        <th style={{ textAlign: 'right' }}>Net P&L</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dayStats.map(d => (
                        <tr key={d.day_index}>
                          <td style={{ fontWeight: 800 }}>{d.day_name}</td>
                          <td className="mono">{d.trade_count}</td>
                          <td className="mono" style={{ color: d.win_rate >= 50 ? 'var(--profit)' : 'var(--warning)', fontWeight: 700 }}>
                            {formatPercent(d.win_rate)}
                          </td>
                          <td className="mono">{d.avg_r ? formatRMultiple(d.avg_r) : '-'}</td>
                          <td className="mono" style={{ textAlign: 'right', fontWeight: 800, color: d.net_pnl >= 0 ? 'var(--profit)' : 'var(--loss)' }}>
                            {formatCurrency(d.net_pnl)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                  No day of week data recorded for this account.
                </div>
              )}
            </div>
          )}

          {/* SubTab: Mistakes Cost Matrix */}
          {activeEdgeSubTab === 'mistakes' && (
            <div className="card" style={{ padding: '22px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 800, marginBottom: '16px' }}>
                Mistake Cost Matrix ({account.name})
              </h3>
              {mistakeStats.length > 0 ? (
                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Mistake Tag</th>
                        <th>Occurrences</th>
                        <th>Win Rate</th>
                        <th>Avg Cost</th>
                        <th style={{ textAlign: 'right' }}>Total Cost / P&L</th>
                      </tr>
                    </thead>
                    <tbody>
                      {mistakeStats.map(m => (
                        <tr key={m.mistake_name}>
                          <td style={{ fontWeight: 800 }}>{m.mistake_name}</td>
                          <td className="mono">{m.occurrence_count}</td>
                          <td className="mono">{formatPercent(m.win_rate)}</td>
                          <td className="mono" style={{ color: 'var(--loss)' }}>{formatCurrency(m.avg_pnl)}</td>
                          <td className="mono" style={{ textAlign: 'right', fontWeight: 800, color: m.total_pnl >= 0 ? 'var(--profit)' : 'var(--loss)' }}>
                            {formatCurrency(m.total_pnl)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                  No mistakes tagged on this account's trades yet. Review trades to uncover execution discipline leaks.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Equity Growth Curve */}
      {activeTab === 'equity' && (
        <div className="card" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <TrendingUp size={18} color="var(--accent-primary)" />
              <h3 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                Account Cumulative Equity Curve ({account.name})
              </h3>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                {equityData.length} Closed Trade Data Points
              </span>
            </div>
          </div>
          <EquityChart data={equityData} height={320} />
        </div>
      )}

      {/* Tab 4: Trade History & Execution Logs */}
      {activeTab === 'trades' && (
        <div className="card" style={{ padding: '22px' }}>
          
          {/* Header with Title and Search/Filters */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '14px' }}>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                Account Trade History ({filteredTrades.length} of {accountTrades.length})
              </h3>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Closed trades strictly assigned to MT5 account #{account.account_number || account.name}
              </span>
            </div>

            {/* Quick Search & Filters Bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {/* Symbol/Notes Search */}
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  placeholder="Search symbol, notes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="input"
                  style={{ paddingLeft: '32px', fontSize: '12px', height: '34px', width: '180px' }}
                />
              </div>

              {/* Filter Pills */}
              <div style={{ display: 'flex', background: 'var(--bg-input)', padding: '2px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', gap: '2px' }}>
                {[
                  { id: 'ALL', label: 'All' },
                  { id: 'WIN', label: 'Wins' },
                  { id: 'LOSS', label: 'Losses' },
                  { id: 'UNREVIEWED', label: 'Unreviewed' }
                ].map(f => (
                  <button
                    key={f.id}
                    onClick={() => setWinLossFilter(f.id as any)}
                    className={`btn ${winLossFilter === f.id ? 'btn-primary' : 'btn-ghost'}`}
                    style={{ fontSize: '11px', padding: '4px 10px', height: '28px' }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Active Calendar Day Filter Banner */}
          {selectedDayFilter && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'var(--accent-primary-subtle)',
              border: '1px solid var(--accent-primary)',
              borderRadius: 'var(--radius-md)',
              padding: '8px 14px',
              marginBottom: '14px',
              fontSize: '12px',
              fontWeight: 700,
              color: 'var(--accent-primary)'
            }}>
              <span>Filtered by Calendar Day: {selectedDayFilter} ({filteredTrades.length} trades)</span>
              <button 
                onClick={() => setSelectedDayFilter(null)} 
                className="btn btn-ghost"
                style={{ padding: '2px 8px', fontSize: '11px', height: '24px', color: 'var(--accent-primary)' }}
              >
                Clear Day Filter
              </button>
            </div>
          )}

          {/* Trade Table */}
          {filteredTrades.length > 0 ? (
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
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Journal</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTrades.map(t => {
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
            <div style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-muted)', fontSize: '13px' }}>
              {selectedDayFilter 
                ? `No trades found for ${selectedDayFilter}.`
                : searchQuery || winLossFilter !== 'ALL'
                ? 'No trades match the current filter query.'
                : 'No closed trades recorded for this personal account yet. Sync with MT5 or log a trade.'}
            </div>
          )}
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
          onNavigateTrade={(newId) => setActiveReviewTradeId(newId)}
        />
      )}
    </div>
  );
};
