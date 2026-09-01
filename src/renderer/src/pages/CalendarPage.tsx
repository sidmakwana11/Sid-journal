import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon, 
  Award, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle,
  Sparkles,
  Wallet,
  Shield,
  Layers
} from 'lucide-react';
import { DailyReviewModal } from '../components/calendar/DailyReviewModal';
import { MonthlyWeeklyAnalysis } from '../components/calendar/MonthlyWeeklyAnalysis';
import { useAccount } from '../context/AccountContext';
import { Trade } from '../types';
import { formatCurrency, formatPercent, formatRMultiple } from '../utils/formatters';
import { isPropFailed } from '../utils/propStatus';

export const CalendarPage: React.FC = () => {
  const { personalAccounts, fundedAccounts, selectedTarget, setSelectedTarget, globalRefreshKey } = useAccount();

  const [currentDate, setCurrentDate] = useState(new Date());
  const [dailyPnLMap, setDailyPnLMap] = useState<Map<string, { pnl: number; count: number; wins: number; losses: number }>>(new Map());
  const [monthTrades, setMonthTrades] = useState<Trade[]>([]);
  const [monthlySummary, setMonthlySummary] = useState<any>(null);
  const [selectedDateForReview, setSelectedDateForReview] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'calendar' | 'monthly_review'>('calendar');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth() + 1; // 1-indexed

  useEffect(() => {
    if (!window.tradingJournal) return;

    const loadCalendarData = async () => {
      try {
        let accId: string | undefined;
        let phaseId: string | undefined;
        if (selectedTarget.type === 'personal') accId = selectedTarget.accountId;
        if (selectedTarget.type === 'phase') phaseId = selectedTarget.phaseId;

        const dateFrom = `${year}-${month < 10 ? '0' + month : month}-01`;
        const lastDay = new Date(year, month, 0).getDate();
        const dateTo = `${year}-${month < 10 ? '0' + month : month}-${lastDay < 10 ? '0' + lastDay : lastDay}`;

        const [dailyPnl, monthlySum, tradesRes] = await Promise.all([
          window.tradingJournal.trades.getDailyPnL({ accountId: accId, fundedPhaseId: phaseId, dateFrom, dateTo }),
          window.tradingJournal.calendar.getMonthlySummary(year, month, accId, phaseId),
          window.tradingJournal.trades.getAll({ accountId: accId, fundedPhaseId: phaseId, dateFrom, dateTo, limit: 1000 })
        ]);

        const map = new Map<string, { pnl: number; count: number; wins: number; losses: number }>();
        dailyPnl.forEach(d => {
          map.set(d.date, d);
        });
        setDailyPnLMap(map);
        setMonthlySummary(monthlySum);
        setMonthTrades(tradesRes?.trades || []);
      } catch (err) {
        console.error('Error loading calendar data:', err);
      }
    };

    loadCalendarData();
  }, [currentDate, selectedTarget, globalRefreshKey]);

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 2, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month, 1));
  };

  // Generate calendar days
  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDayOfWeek = new Date(year, month - 1, 1).getDay(); // 0 = Sun

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return (
    <div className="page-body">
      {/* Top Navigation & Tabs */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.02em' }}>
            {monthNames[month - 1]} {year}
          </h1>

          <div style={{ display: 'flex', gap: '4px' }}>
            <button onClick={handlePrevMonth} className="btn btn-secondary" style={{ padding: '6px 10px' }} title="Previous Month">
              <ChevronLeft size={16} />
            </button>
            <button onClick={handleNextMonth} className="btn btn-secondary" style={{ padding: '6px 10px' }} title="Next Month">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* View Toggle */}
        <div style={{ display: 'flex', background: 'var(--bg-input)', padding: '3px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', gap: '2px' }}>
          <button
            onClick={() => setActiveTab('calendar')}
            className={`btn ${activeTab === 'calendar' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ fontSize: '12px', padding: '5px 14px' }}
          >
            Calendar Grid
          </button>
          <button
            onClick={() => setActiveTab('monthly_review')}
            className={`btn ${activeTab === 'monthly_review' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ fontSize: '12px', padding: '5px 14px' }}
          >
            Monthly Performance Review
          </button>
        </div>
      </div>

      {/* Account Workspace Scoping Banner */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: 'var(--bg-card)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-lg)',
        padding: '10px 16px',
        marginBottom: '18px',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            background: selectedTarget.type === 'personal' ? 'var(--accent-primary-subtle)' : selectedTarget.type === 'phase' ? 'var(--warning-subtle)' : 'rgba(168, 85, 247, 0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: selectedTarget.type === 'personal' ? 'var(--accent-primary)' : selectedTarget.type === 'phase' ? 'var(--warning)' : '#a855f7'
          }}>
            {selectedTarget.type === 'personal' ? <Wallet size={16} /> : selectedTarget.type === 'phase' ? <Shield size={16} /> : <Layers size={16} />}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em' }}>
              Viewing Calendar For:
            </span>
            <select
              value={selectedTarget.type === 'aggregated' ? 'all' : selectedTarget.type === 'personal' ? `personal:${selectedTarget.accountId}` : selectedTarget.type === 'phase' ? `phase:${selectedTarget.phaseId}` : 'all'}
              onChange={(e) => {
                const val = e.target.value;
                if (val === 'all') {
                  setSelectedTarget({ type: 'aggregated' });
                } else if (val.startsWith('personal:')) {
                  const accId = val.replace('personal:', '');
                  const acc = personalAccounts.find(a => a.id === accId);
                  if (acc) {
                    setSelectedTarget({ type: 'personal', accountId: accId, account: acc });
                  }
                } else if (val.startsWith('phase:')) {
                  const phId = val.replace('phase:', '');
                  const allPhases = fundedAccounts.flatMap(fa => (fa.phases || []).map(p => ({ ...p, parentAccount: fa })));
                  const ph = allPhases.find(p => p.id === phId);
                  if (ph && ph.parentAccount) {
                    setSelectedTarget({ type: 'phase', phaseId: phId, phase: ph, fundedAccount: ph.parentAccount });
                  }
                }
              }}
              className="select"
              style={{ fontSize: '12px', fontWeight: 700, padding: '5px 12px', background: 'var(--bg-input)', borderColor: 'var(--border-hover)', minWidth: '220px' }}
            >
              <option value="all">🌐 All Combined Accounts</option>
              <optgroup label="Personal Accounts">
                {personalAccounts.map(a => (
                  <option key={a.id} value={`personal:${a.id}`}>{a.name} ({a.broker || 'Personal'})</option>
                ))}
              </optgroup>
              <optgroup label="Funded Prop Evaluation Phases">
                {fundedAccounts.flatMap(fa => (fa.phases || []).map((p: any) => {
                  const isFail = isPropFailed(p.status, p.is_rule_breached) || isPropFailed(fa.status);
                  return (
                    <option key={p.id} value={`phase:${p.id}`}>
                      {fa.name} • {p.name} {isFail ? '[FAILED]' : `(${p.phase_type})`}
                    </option>
                  );
                }))}
              </optgroup>
            </select>
          </div>
        </div>

        {/* Quick status indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {selectedTarget.type === 'personal' && (
            <span className="badge badge-profit" style={{ fontSize: '11px' }}>
              Personal Account · {selectedTarget.account.broker || 'Active'}
            </span>
          )}
          {selectedTarget.type === 'phase' && (
            <span style={{
              fontSize: '11px',
              fontWeight: 700,
              color: isPropFailed(selectedTarget.phase?.status, selectedTarget.phase?.is_rule_breached) ? 'var(--loss)' : 'var(--warning)',
              background: isPropFailed(selectedTarget.phase?.status, selectedTarget.phase?.is_rule_breached) ? 'rgba(239, 68, 68, 0.15)' : 'var(--warning-subtle)',
              padding: '3px 8px',
              borderRadius: 'var(--radius-xs)'
            }}>
              {selectedTarget.fundedAccount?.prop_firm_name} · {selectedTarget.phase?.name}
            </span>
          )}
          {selectedTarget.type === 'aggregated' && (
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#a855f7', background: 'rgba(168, 85, 247, 0.15)', padding: '3px 8px', borderRadius: 'var(--radius-xs)' }}>
              All Accounts Aggregated
            </span>
          )}
        </div>
      </div>

      {activeTab === 'calendar' ? (
        <>
          <div className="card" style={{ padding: '22px' }}>
          {/* Day of Week Headers */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '10px', marginBottom: '10px', textAlign: 'center' }}>
            {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map(d => (
              <div key={d} style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.08em' }}>
                {d}
              </div>
            ))}
          </div>

          {/* Calendar Grid Cells */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '10px' }}>
            {/* Empty offset days */}
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} style={{ height: '100px', background: 'transparent' }} />
            ))}

            {/* Actual Month Days */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const dateStr = `${year}-${month < 10 ? '0' + month : month}-${dayNum < 10 ? '0' + dayNum : dayNum}`;
              const dayData = dailyPnLMap.get(dateStr);

              const isTradingDay = Boolean(dayData && dayData.count > 0);
              const isProfit = dayData && dayData.pnl > 0;
              const isLoss = dayData && dayData.pnl < 0;

              return (
                <div
                  key={dayNum}
                  onClick={() => setSelectedDateForReview(dateStr)}
                  style={{
                    height: '100px',
                    backgroundColor: isTradingDay
                      ? isProfit
                        ? 'var(--profit-subtle)'
                        : isLoss
                        ? 'var(--loss-subtle)'
                        : 'var(--bg-card-alt)'
                      : 'var(--bg-input)',
                    border: '1px solid',
                    borderColor: isTradingDay
                      ? isProfit
                        ? 'var(--profit-border)'
                        : isLoss
                        ? 'var(--loss-border)'
                        : 'var(--border-color)'
                      : 'var(--border-subtle)',
                    borderRadius: 'var(--radius-md)',
                    padding: '10px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    boxShadow: isTradingDay ? (isProfit ? '0 0 12px var(--profit-subtle)' : '0 0 12px var(--loss-subtle)') : 'none',
                    transition: 'all 0.18s cubic-bezier(0.16, 1, 0.3, 1)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.borderColor = 'var(--border-hover)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = isTradingDay
                      ? isProfit ? 'var(--profit-border)' : isLoss ? 'var(--loss-border)' : 'var(--border-color)'
                      : 'var(--border-subtle)';
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="mono" style={{ fontSize: '12px', fontWeight: 800, color: isTradingDay ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                      {dayNum}
                    </span>
                    {dayData && dayData.count > 0 && (
                      <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 700, background: 'var(--bg-input)', padding: '1px 5px', borderRadius: '4px', border: '1px solid var(--border-subtle)' }}>
                        {dayData.count} {dayData.count === 1 ? 'trade' : 'trades'}
                      </span>
                    )}
                  </div>

                  {dayData && dayData.count > 0 ? (
                    <div>
                      <div className="mono" style={{
                        fontSize: '14px',
                        fontWeight: 800,
                        color: isProfit ? 'var(--profit)' : isLoss ? 'var(--loss)' : 'var(--text-primary)'
                      }}>
                        {formatCurrency(dayData.pnl)}
                      </div>
                      <div style={{ fontSize: '10px', color: 'var(--text-secondary)', marginTop: '2px', fontWeight: 600 }}>
                        {dayData.wins}W · {dayData.losses}L ({dayData.count > 0 ? ((dayData.wins / dayData.count) * 100).toFixed(0) : 0}%)
                      </div>
                    </div>
                  ) : (
                    <div style={{ fontSize: '11px', color: 'var(--border-color)' }}>-</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Monthly & Weekly Analysis Section Below Calendar */}
        <MonthlyWeeklyAnalysis
          year={year}
          month={month}
          trades={monthTrades}
          dailyPnLMap={dailyPnLMap}
          monthlySummary={monthlySummary}
          onSelectDateForReview={(dateStr) => setSelectedDateForReview(dateStr)}
        />
      </>
      ) : (
        /* Monthly Review Summary Tab */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {monthlySummary ? (
            <>
              <div className="grid-cols-4">
                <div className="card">
                  <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.06em' }}>Monthly Net P&L</div>
                  <div className="mono" style={{ fontSize: '24px', fontWeight: 800, color: monthlySummary.monthly_pnl >= 0 ? 'var(--profit)' : 'var(--loss)', marginTop: '4px' }}>
                    {formatCurrency(monthlySummary.monthly_pnl)}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                    {monthlySummary.total_trades} Trades Taken
                  </div>
                </div>

                <div className="card">
                  <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.06em' }}>Win Rate & Factor</div>
                  <div className="mono" style={{ fontSize: '24px', fontWeight: 800, color: monthlySummary.win_rate >= 50 ? 'var(--profit)' : 'var(--warning)', marginTop: '4px' }}>
                    {formatPercent(monthlySummary.win_rate)}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Profit Factor: <span className="mono" style={{ fontWeight: 700 }}>{monthlySummary.profit_factor}</span>
                  </div>
                </div>

                <div className="card">
                  <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.06em' }}>Best & Worst Day</div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--profit)', marginTop: '6px' }}>
                    Best: {monthlySummary.best_day}
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--loss)', marginTop: '3px' }}>
                    Worst: {monthlySummary.worst_day}
                  </div>
                </div>

                <div className="card">
                  <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.06em' }}>Rule Adherence</div>
                  <div className="mono" style={{ fontSize: '24px', fontWeight: 800, color: monthlySummary.rule_compliance >= 80 ? 'var(--profit)' : 'var(--warning)', marginTop: '4px' }}>
                    {formatPercent(monthlySummary.rule_compliance)}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--loss)', marginTop: '4px' }}>
                    Top Mistake: {monthlySummary.most_common_mistake}
                  </div>
                </div>
              </div>

              {/* Deep Dive Breakdown */}
              <div className="card" style={{ padding: '22px' }}>
                <h3 style={{ fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '16px', letterSpacing: '0.06em' }}>
                  Monthly Strategy & Discipline Breakdown
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  <div style={{ padding: '16px', background: 'var(--profit-subtle)', border: '1px solid var(--profit-border)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--profit)', textTransform: 'uppercase', marginBottom: '4px' }}>Top Performing Strategy</div>
                    <div style={{ fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)' }}>
                      {monthlySummary.best_strategy}
                    </div>
                  </div>
                  <div style={{ padding: '16px', background: 'var(--loss-subtle)', border: '1px solid var(--loss-border)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--loss)', textTransform: 'uppercase', marginBottom: '4px' }}>Underperforming Strategy</div>
                    <div style={{ fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)' }}>
                      {monthlySummary.worst_strategy}
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="card" style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
              No trading activity recorded for this month.
            </div>
          )}
        </div>
      )}

      {/* Daily Review Reflection Modal */}
      {selectedDateForReview && (
        <DailyReviewModal
          isOpen={Boolean(selectedDateForReview)}
          onClose={() => setSelectedDateForReview(null)}
          date={selectedDateForReview}
        />
      )}
    </div>
  );
};
