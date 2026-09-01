import React, { useState, useMemo } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Award, 
  Calendar as CalendarIcon, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  ArrowUpRight, 
  ArrowDownRight, 
  ChevronDown, 
  ChevronUp, 
  Sparkles, 
  Layers, 
  BarChart3, 
  Filter, 
  Activity, 
  Zap, 
  Target,
  ShieldCheck,
  Percent,
  Compass
} from 'lucide-react';
import { Trade } from '../../types';
import { formatCurrency, formatPercent, formatRMultiple, formatTime } from '../../utils/formatters';

interface DailyPnLEntry {
  pnl: number;
  count: number;
  wins: number;
  losses: number;
}

interface MonthlyWeeklyAnalysisProps {
  year: number;
  month: number; // 1-indexed (1 = Jan, 12 = Dec)
  trades: Trade[];
  dailyPnLMap: Map<string, DailyPnLEntry>;
  monthlySummary: any;
  onSelectDateForReview: (dateStr: string) => void;
}

interface WeekData {
  weekNumber: number;
  startDateStr: string;
  endDateStr: string;
  displayRange: string;
  days: {
    dateStr: string;
    dayNum: number;
    dayOfWeek: number; // 0 = Sun, 6 = Sat
    dayName: string;
    isCurrentMonth: boolean;
    data?: DailyPnLEntry;
  }[];
  trades: Trade[];
  pnl: number;
  tradeCount: number;
  wins: number;
  losses: number;
  breakevens: number;
  winRate: number;
  profitFactor: number;
  grossProfit: number;
  grossLoss: number;
  avgWin: number;
  avgLoss: number;
  totalR: number;
  avgR: number;
  activeDays: number;
  greenDays: number;
  redDays: number;
  bestTrade: Trade | null;
  worstTrade: Trade | null;
  topSymbol: string;
  status: 'profit' | 'loss' | 'breakeven' | 'empty';
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const DAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_NAMES_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const MonthlyWeeklyAnalysis: React.FC<MonthlyWeeklyAnalysisProps> = ({
  year,
  month,
  trades,
  dailyPnLMap,
  monthlySummary,
  onSelectDateForReview
}) => {
  const [activeAnalysisTab, setActiveAnalysisTab] = useState<'all' | 'weekly' | 'days' | 'trades'>('all');
  const [expandedWeeks, setExpandedWeeks] = useState<Record<number, boolean>>({});

  const toggleWeekExpand = (weekNum: number) => {
    setExpandedWeeks(prev => ({
      ...prev,
      [weekNum]: !prev[weekNum]
    }));
  };

  const expandAllWeeks = () => {
    const allExp: Record<number, boolean> = {};
    weeklyData.forEach(w => { allExp[w.weekNumber] = true; });
    setExpandedWeeks(allExp);
  };

  const collapseAllWeeks = () => {
    setExpandedWeeks({});
  };

  // 1. Calculate Calendar Grid Weeks & Statistics
  const weeklyData = useMemo<WeekData[]>(() => {
    const daysInMonth = new Date(year, month, 0).getDate();
    const firstDayOfWeek = new Date(year, month - 1, 1).getDay(); // 0 = Sun

    const weeks: WeekData[] = [];
    let currentDayNum = 1;
    let weekIndex = 1;

    // Calculate total rows in calendar grid
    const totalCells = firstDayOfWeek + daysInMonth;
    const totalWeeks = Math.ceil(totalCells / 7);

    for (let w = 0; w < totalWeeks; w++) {
      const daysInThisWeek: WeekData['days'] = [];
      let weekStartDayNum = 0;
      let weekEndDayNum = 0;

      for (let d = 0; d < 7; d++) {
        const cellIndex = w * 7 + d;
        if (cellIndex < firstDayOfWeek || currentDayNum > daysInMonth) {
          // Off-month padding day
          daysInThisWeek.push({
            dateStr: '',
            dayNum: 0,
            dayOfWeek: d,
            dayName: DAY_NAMES_SHORT[d],
            isCurrentMonth: false
          });
        } else {
          const dayNum = currentDayNum;
          if (weekStartDayNum === 0) weekStartDayNum = dayNum;
          weekEndDayNum = dayNum;

          const dateStr = `${year}-${month < 10 ? '0' + month : month}-${dayNum < 10 ? '0' + dayNum : dayNum}`;
          const dayData = dailyPnLMap.get(dateStr);

          daysInThisWeek.push({
            dateStr,
            dayNum,
            dayOfWeek: d,
            dayName: DAY_NAMES_SHORT[d],
            isCurrentMonth: true,
            data: dayData
          });
          currentDayNum++;
        }
      }

      if (weekStartDayNum > 0 && weekEndDayNum > 0) {
        const startStr = `${year}-${month < 10 ? '0' + month : month}-${weekStartDayNum < 10 ? '0' + weekStartDayNum : weekStartDayNum}`;
        const endStr = `${year}-${month < 10 ? '0' + month : month}-${weekEndDayNum < 10 ? '0' + weekEndDayNum : weekEndDayNum}`;
        const monthShort = MONTH_NAMES[month - 1].slice(0, 3);
        const displayRange = `${monthShort} ${weekStartDayNum} – ${monthShort} ${weekEndDayNum}`;

        // Filter trades belonging to this week
        const weekTrades = trades.filter(t => {
          if (!t.close_time) return false;
          const tDate = t.close_time.substring(0, 10).replace(/\./g, '-');
          return tDate >= startStr && tDate <= endStr;
        });

        // Compute metrics
        let pnl = 0;
        let wins = 0;
        let losses = 0;
        let breakevens = 0;
        let grossProfit = 0;
        let grossLoss = 0;
        let rSum = 0;
        let rCount = 0;
        let bestTrade: Trade | null = null;
        let worstTrade: Trade | null = null;
        const symbolCounts: Record<string, number> = {};

        weekTrades.forEach(t => {
          const net = Number(t.net_pnl) || 0;
          pnl += net;
          if (net > 0) {
            wins++;
            grossProfit += net;
          } else if (net < 0) {
            losses++;
            grossLoss += Math.abs(net);
          } else {
            breakevens++;
          }

          if (t.r_multiple !== null && t.r_multiple !== undefined && !isNaN(Number(t.r_multiple))) {
            rSum += Number(t.r_multiple);
            rCount++;
          }

          if (!bestTrade || net > Number(bestTrade.net_pnl)) bestTrade = t;
          if (!worstTrade || net < Number(worstTrade.net_pnl)) worstTrade = t;

          if (t.symbol) {
            symbolCounts[t.symbol] = (symbolCounts[t.symbol] || 0) + 1;
          }
        });

        // Top symbol
        let topSymbol = 'None';
        let maxCount = 0;
        Object.entries(symbolCounts).forEach(([sym, count]) => {
          if (count > maxCount) {
            maxCount = count;
            topSymbol = sym;
          }
        });

        const tradeCount = weekTrades.length;
        const winRate = tradeCount > 0 ? (wins / tradeCount) * 100 : 0;
        const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : (grossProfit > 0 ? 999.99 : 0);
        const avgWin = wins > 0 ? grossProfit / wins : 0;
        const avgLoss = losses > 0 ? grossLoss / losses : 0;
        const avgR = rCount > 0 ? rSum / rCount : 0;

        let activeDays = 0;
        let greenDays = 0;
        let redDays = 0;

        daysInThisWeek.forEach(d => {
          if (d.isCurrentMonth && d.data && d.data.count > 0) {
            activeDays++;
            if (d.data.pnl > 0) greenDays++;
            else if (d.data.pnl < 0) redDays++;
          }
        });

        let status: WeekData['status'] = 'empty';
        if (tradeCount > 0 || activeDays > 0) {
          if (pnl > 0.01) status = 'profit';
          else if (pnl < -0.01) status = 'loss';
          else status = 'breakeven';
        }

        weeks.push({
          weekNumber: weekIndex++,
          startDateStr: startStr,
          endDateStr: endStr,
          displayRange,
          days: daysInThisWeek,
          trades: weekTrades,
          pnl: Number(pnl.toFixed(2)),
          tradeCount,
          wins,
          losses,
          breakevens,
          winRate: Number(winRate.toFixed(1)),
          profitFactor: Number(profitFactor.toFixed(2)),
          grossProfit: Number(grossProfit.toFixed(2)),
          grossLoss: Number(grossLoss.toFixed(2)),
          avgWin: Number(avgWin.toFixed(2)),
          avgLoss: Number(avgLoss.toFixed(2)),
          totalR: Number(rSum.toFixed(2)),
          avgR: Number(avgR.toFixed(2)),
          activeDays,
          greenDays,
          redDays,
          bestTrade,
          worstTrade,
          topSymbol,
          status
        });
      }
    }

    return weeks;
  }, [year, month, trades, dailyPnLMap]);

  // 2. Compute Comprehensive Monthly Metrics
  const monthlyMetrics = useMemo(() => {
    let totalPnl = 0;
    let totalTrades = trades.length;
    let wins = 0;
    let losses = 0;
    let breakevens = 0;
    let grossWin = 0;
    let grossLoss = 0;
    let rSum = 0;
    let rCount = 0;
    let bestTrade: Trade | null = null;
    let worstTrade: Trade | null = null;

    trades.forEach(t => {
      const net = Number(t.net_pnl) || 0;
      totalPnl += net;
      if (net > 0) {
        wins++;
        grossWin += net;
      } else if (net < 0) {
        losses++;
        grossLoss += Math.abs(net);
      } else {
        breakevens++;
      }

      if (t.r_multiple !== null && t.r_multiple !== undefined && !isNaN(Number(t.r_multiple))) {
        rSum += Number(t.r_multiple);
        rCount++;
      }

      if (!bestTrade || net > Number(bestTrade.net_pnl)) bestTrade = t;
      if (!worstTrade || net < Number(worstTrade.net_pnl)) worstTrade = t;
    });

    const winRate = totalTrades > 0 ? (wins / totalTrades) * 100 : 0;
    const profitFactor = grossLoss > 0 ? grossWin / grossLoss : (grossWin > 0 ? 999.99 : 0);
    const avgWin = wins > 0 ? grossWin / wins : 0;
    const avgLoss = losses > 0 ? grossLoss / losses : 0;
    const payoffRatio = avgLoss > 0 ? avgWin / avgLoss : (avgWin > 0 ? 99 : 0);
    const expectancy = totalTrades > 0 ? totalPnl / totalTrades : 0;
    const avgR = rCount > 0 ? rSum / rCount : 0;

    // Day consistency
    let activeTradingDays = 0;
    let profitableDays = 0;
    let losingDays = 0;
    let breakevenDays = 0;
    let maxDayPnl = -Infinity;
    let minDayPnl = Infinity;
    let bestDayStr = 'N/A';
    let worstDayStr = 'N/A';

    dailyPnLMap.forEach((data, dateStr) => {
      if (data.count > 0) {
        activeTradingDays++;
        if (data.pnl > 0) profitableDays++;
        else if (data.pnl < 0) losingDays++;
        else breakevenDays++;

        if (data.pnl > maxDayPnl) {
          maxDayPnl = data.pnl;
          bestDayStr = `${dateStr} (${formatCurrency(data.pnl)})`;
        }
        if (data.pnl < minDayPnl) {
          minDayPnl = data.pnl;
          worstDayStr = `${dateStr} (${formatCurrency(data.pnl)})`;
        }
      }
    });

    const dayWinRate = activeTradingDays > 0 ? (profitableDays / activeTradingDays) * 100 : 0;

    // Profitable weeks vs losing weeks
    const profitableWeeks = weeklyData.filter(w => w.status === 'profit').length;
    const losingWeeks = weeklyData.filter(w => w.status === 'loss').length;
    const activeWeeks = weeklyData.filter(w => w.status !== 'empty').length;

    return {
      totalPnl: Number(totalPnl.toFixed(2)),
      totalTrades,
      wins,
      losses,
      breakevens,
      winRate: Number(winRate.toFixed(1)),
      profitFactor: Number(profitFactor.toFixed(2)),
      grossWin: Number(grossWin.toFixed(2)),
      grossLoss: Number(grossLoss.toFixed(2)),
      avgWin: Number(avgWin.toFixed(2)),
      avgLoss: Number(avgLoss.toFixed(2)),
      payoffRatio: Number(payoffRatio.toFixed(2)),
      expectancy: Number(expectancy.toFixed(2)),
      totalR: Number(rSum.toFixed(2)),
      avgR: Number(avgR.toFixed(2)),
      activeTradingDays,
      profitableDays,
      losingDays,
      breakevenDays,
      dayWinRate: Number(dayWinRate.toFixed(1)),
      bestDayStr: maxDayPnl !== -Infinity ? bestDayStr : 'N/A',
      worstDayStr: minDayPnl !== Infinity ? worstDayStr : 'N/A',
      bestTrade,
      worstTrade,
      profitableWeeks,
      losingWeeks,
      activeWeeks,
      totalWeeks: weeklyData.length
    };
  }, [trades, dailyPnLMap, weeklyData]);

  // 3. Day of Week Analysis (Monday - Friday / Sunday - Saturday)
  const dayOfWeekStats = useMemo(() => {
    const stats: Array<{
      dayIndex: number;
      dayName: string;
      tradeCount: number;
      pnl: number;
      wins: number;
      losses: number;
      winRate: number;
      avgPnl: number;
    }> = DAY_NAMES_FULL.map((name, idx) => ({
      dayIndex: idx,
      dayName: name,
      tradeCount: 0,
      pnl: 0,
      wins: 0,
      losses: 0,
      winRate: 0,
      avgPnl: 0
    }));

    trades.forEach(t => {
      if (!t.close_time) return;
      const cleanTime = t.close_time.replace(/\./g, '-');
      const dayIdx = new Date(cleanTime).getDay();
      if (dayIdx >= 0 && dayIdx <= 6) {
        const net = Number(t.net_pnl) || 0;
        stats[dayIdx].tradeCount++;
        stats[dayIdx].pnl += net;
        if (net > 0) stats[dayIdx].wins++;
        else if (net < 0) stats[dayIdx].losses++;
      }
    });

    return stats.map(s => ({
      ...s,
      pnl: Number(s.pnl.toFixed(2)),
      winRate: s.tradeCount > 0 ? Number(((s.wins / s.tradeCount) * 100).toFixed(1)) : 0,
      avgPnl: s.tradeCount > 0 ? Number((s.pnl / s.tradeCount).toFixed(2)) : 0
    }));
  }, [trades]);

  const monthName = MONTH_NAMES[month - 1];

  return (
    <div style={{ marginTop: '26px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Section Header with Mode Toggles */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '14px',
        background: 'var(--bg-card)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-lg)',
        padding: '14px 20px',
        boxShadow: 'var(--shadow-sm)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.2) 0%, rgba(168, 85, 247, 0.2) 100%)',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--accent-primary)'
          }}>
            <Activity size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h2 style={{ fontSize: '17px', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
                {monthName} {year} · Performance & Weekly Analysis
              </h2>
              <span className="badge badge-primary" style={{ fontSize: '11px', padding: '2px 8px' }}>
                {monthlyMetrics.totalTrades} {monthlyMetrics.totalTrades === 1 ? 'Trade' : 'Trades'}
              </span>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Granular breakdown across weekly cycles, daily consistency, and edge expectancy.
            </p>
          </div>
        </div>

        {/* View Switcher Pills */}
        <div style={{
          display: 'flex',
          background: 'var(--bg-input)',
          padding: '3px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-subtle)',
          gap: '3px'
        }}>
          <button
            onClick={() => setActiveAnalysisTab('all')}
            className={`btn ${activeAnalysisTab === 'all' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ fontSize: '11px', padding: '5px 12px', height: 'auto' }}
          >
            <Compass size={13} style={{ marginRight: '5px' }} />
            Comprehensive View
          </button>
          <button
            onClick={() => setActiveAnalysisTab('weekly')}
            className={`btn ${activeAnalysisTab === 'weekly' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ fontSize: '11px', padding: '5px 12px', height: 'auto' }}
          >
            <CalendarIcon size={13} style={{ marginRight: '5px' }} />
            Weekly Breakdown ({weeklyData.length})
          </button>
          <button
            onClick={() => setActiveAnalysisTab('days')}
            className={`btn ${activeAnalysisTab === 'days' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ fontSize: '11px', padding: '5px 12px', height: 'auto' }}
          >
            <BarChart3 size={13} style={{ marginRight: '5px' }} />
            Day of Week Edge
          </button>
          <button
            onClick={() => setActiveAnalysisTab('trades')}
            className={`btn ${activeAnalysisTab === 'trades' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ fontSize: '11px', padding: '5px 12px', height: 'auto' }}
          >
            <Layers size={13} style={{ marginRight: '5px' }} />
            Month Trades ({trades.length})
          </button>
        </div>
      </div>

      {/* PART 1: HIGH-LEVEL MONTHLY METRICS TILES */}
      <div className="grid-cols-4" style={{ gap: '14px' }}>
        {/* Tile 1: Monthly Net P&L */}
        <div className="card" style={{
          position: 'relative',
          overflow: 'hidden',
          borderLeft: `4px solid ${monthlyMetrics.totalPnl > 0 ? 'var(--profit)' : monthlyMetrics.totalPnl < 0 ? 'var(--loss)' : 'var(--border-color)'}`,
          padding: '16px 18px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.06em' }}>
              Monthly Net P&L
            </span>
            <span style={{
              fontSize: '11px',
              fontWeight: 700,
              color: monthlyMetrics.totalPnl >= 0 ? 'var(--profit)' : 'var(--loss)',
              background: monthlyMetrics.totalPnl >= 0 ? 'var(--profit-subtle)' : 'var(--loss-subtle)',
              padding: '2px 7px',
              borderRadius: 'var(--radius-xs)',
              display: 'flex',
              alignItems: 'center',
              gap: '3px'
            }}>
              {monthlyMetrics.totalPnl >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              {monthlyMetrics.totalPnl >= 0 ? 'Profitable' : 'Drawdown'}
            </span>
          </div>

          <div className="mono" style={{
            fontSize: '26px',
            fontWeight: 900,
            letterSpacing: '-0.03em',
            color: monthlyMetrics.totalPnl > 0 ? 'var(--profit)' : monthlyMetrics.totalPnl < 0 ? 'var(--loss)' : 'var(--text-primary)',
            marginTop: '8px'
          }}>
            {formatCurrency(monthlyMetrics.totalPnl)}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px', fontSize: '11px', color: 'var(--text-secondary)', borderTop: '1px solid var(--border-subtle)', paddingTop: '8px' }}>
            <span>Gross: <span style={{ color: 'var(--profit)', fontWeight: 700 }}>+{formatCurrency(monthlyMetrics.grossWin).replace('+', '')}</span></span>
            <span>Loss: <span style={{ color: 'var(--loss)', fontWeight: 700 }}>-{formatCurrency(monthlyMetrics.grossLoss).replace('-', '').replace('+', '')}</span></span>
          </div>
        </div>

        {/* Tile 2: Win Rate & Profit Factor */}
        <div className="card" style={{ padding: '16px 18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.06em' }}>
              Win Rate & Factor
            </span>
            <span style={{
              fontSize: '11px',
              fontWeight: 700,
              color: monthlyMetrics.profitFactor >= 2.0 ? 'var(--profit)' : monthlyMetrics.profitFactor >= 1.2 ? 'var(--accent-primary)' : 'var(--warning)',
              background: 'var(--bg-input)',
              padding: '2px 7px',
              borderRadius: 'var(--radius-xs)',
              border: '1px solid var(--border-subtle)'
            }}>
              PF: <span className="mono" style={{ fontWeight: 800 }}>{monthlyMetrics.profitFactor > 99 ? '∞' : monthlyMetrics.profitFactor.toFixed(2)}</span>
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '8px' }}>
            <span className="mono" style={{
              fontSize: '26px',
              fontWeight: 900,
              letterSpacing: '-0.03em',
              color: monthlyMetrics.winRate >= 50 ? 'var(--profit)' : monthlyMetrics.winRate > 0 ? 'var(--warning)' : 'var(--text-muted)'
            }}>
              {formatPercent(monthlyMetrics.winRate)}
            </span>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 600 }}>
              ({monthlyMetrics.wins}W · {monthlyMetrics.losses}L · {monthlyMetrics.breakevens}BE)
            </span>
          </div>

          {/* Visual Win Rate progress bar */}
          <div style={{ marginTop: '10px', height: '5px', width: '100%', background: 'var(--loss-subtle)', borderRadius: '999px', overflow: 'hidden', display: 'flex' }}>
            <div style={{
              height: '100%',
              width: `${Math.min(100, Math.max(0, monthlyMetrics.winRate))}%`,
              background: 'var(--profit)',
              borderRadius: '999px',
              transition: 'width 0.4s ease'
            }} />
          </div>
        </div>

        {/* Tile 3: Day Consistency & Active Cycles */}
        <div className="card" style={{ padding: '16px 18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.06em' }}>
              Day & Week Consistency
            </span>
            <span style={{
              fontSize: '11px',
              fontWeight: 700,
              color: 'var(--accent-primary)',
              background: 'var(--accent-primary-subtle)',
              padding: '2px 7px',
              borderRadius: 'var(--radius-xs)'
            }}>
              {monthlyMetrics.dayWinRate}% Green Days
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '8px' }}>
            <span className="mono" style={{ fontSize: '24px', fontWeight: 900, color: 'var(--text-primary)' }}>
              {monthlyMetrics.profitableDays}
            </span>
            <span style={{ fontSize: '12px', color: 'var(--profit)', fontWeight: 700 }}>Green</span>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>/</span>
            <span className="mono" style={{ fontSize: '20px', fontWeight: 800, color: 'var(--loss)' }}>
              {monthlyMetrics.losingDays}
            </span>
            <span style={{ fontSize: '12px', color: 'var(--loss)', fontWeight: 700 }}>Red</span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginLeft: 'auto' }}>
              ({monthlyMetrics.activeTradingDays} active days)
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px', fontSize: '11px', color: 'var(--text-secondary)', borderTop: '1px solid var(--border-subtle)', paddingTop: '8px' }}>
            <span>Weekly Outcome:</span>
            <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
              <span style={{ color: 'var(--profit)' }}>{monthlyMetrics.profitableWeeks}W</span> · <span style={{ color: 'var(--loss)' }}>{monthlyMetrics.losingWeeks}L</span> ({monthlyMetrics.activeWeeks}/{monthlyMetrics.totalWeeks} wks)
            </span>
          </div>
        </div>

        {/* Tile 4: Expectancy & R-Multiple */}
        <div className="card" style={{ padding: '16px 18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.06em' }}>
              Expectancy & R-Value
            </span>
            <span style={{
              fontSize: '11px',
              fontWeight: 700,
              color: monthlyMetrics.totalR >= 0 ? 'var(--profit)' : 'var(--loss)',
              background: 'var(--bg-input)',
              padding: '2px 7px',
              borderRadius: 'var(--radius-xs)',
              border: '1px solid var(--border-subtle)'
            }}>
              Total: <span className="mono">{formatRMultiple(monthlyMetrics.totalR)}</span>
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '8px' }}>
            <span className="mono" style={{
              fontSize: '24px',
              fontWeight: 900,
              color: monthlyMetrics.expectancy >= 0 ? 'var(--profit)' : 'var(--loss)'
            }}>
              {formatCurrency(monthlyMetrics.expectancy)}
            </span>
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              / trade
            </span>
            <span className="mono" style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent-primary)', marginLeft: 'auto' }}>
              Avg {formatRMultiple(monthlyMetrics.avgR)}
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px', fontSize: '11px', color: 'var(--text-secondary)', borderTop: '1px solid var(--border-subtle)', paddingTop: '8px' }}>
            <span>Avg Win/Loss:</span>
            <span>
              <span style={{ color: 'var(--profit)', fontWeight: 700 }}>${monthlyMetrics.avgWin.toFixed(0)}</span>
              {' / '}
              <span style={{ color: 'var(--loss)', fontWeight: 700 }}>${monthlyMetrics.avgLoss.toFixed(0)}</span>
              {' '}
              <span style={{ color: 'var(--text-muted)' }}>({monthlyMetrics.payoffRatio}:1)</span>
            </span>
          </div>
        </div>
      </div>

      {/* PART 2: WEEK-BY-WEEK ANALYSIS CARDS */}
      {(activeAnalysisTab === 'all' || activeAnalysisTab === 'weekly') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 800, letterSpacing: '-0.01em', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Zap size={16} color="var(--accent-primary)" />
                Weekly Performance Breakdown ({weeklyData.length} Calendar Weeks)
              </h3>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                • Click any day to open the Daily Review
              </span>
            </div>

            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                onClick={expandAllWeeks}
                className="btn btn-ghost"
                style={{ fontSize: '11px', padding: '4px 10px', height: 'auto' }}
              >
                Expand All
              </button>
              <button
                onClick={collapseAllWeeks}
                className="btn btn-ghost"
                style={{ fontSize: '11px', padding: '4px 10px', height: 'auto' }}
              >
                Collapse All
              </button>
            </div>
          </div>

          {weeklyData.map((week) => {
            const isExpanded = expandedWeeks[week.weekNumber];
            const isProfitable = week.status === 'profit';
            const isLoss = week.status === 'loss';
            const isInactive = week.status === 'empty';

            return (
              <div
                key={week.weekNumber}
                className="card"
                style={{
                  padding: '0',
                  overflow: 'hidden',
                  border: '1px solid',
                  borderColor: isProfitable
                    ? 'var(--profit-border)'
                    : isLoss
                    ? 'var(--loss-border)'
                    : 'var(--border-color)',
                  background: isProfitable
                    ? 'linear-gradient(180deg, rgba(16, 185, 129, 0.04) 0%, var(--bg-card) 100%)'
                    : isLoss
                    ? 'linear-gradient(180deg, rgba(244, 63, 94, 0.04) 0%, var(--bg-card) 100%)'
                    : 'var(--bg-card)',
                  boxShadow: isProfitable || isLoss ? 'var(--shadow-sm)' : 'none',
                  transition: 'all 0.2s ease'
                }}
              >
                {/* Week Main Summary Row */}
                <div style={{
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '16px',
                  borderBottom: isExpanded ? '1px solid var(--border-subtle)' : 'none'
                }}>
                  {/* Left: Week Badge & Range */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: '220px' }}>
                    <div style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '10px',
                      background: isProfitable
                        ? 'var(--profit-subtle)'
                        : isLoss
                        ? 'var(--loss-subtle)'
                        : 'var(--bg-input)',
                      border: `1px solid ${isProfitable ? 'var(--profit-border)' : isLoss ? 'var(--loss-border)' : 'var(--border-subtle)'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: isProfitable ? 'var(--profit)' : isLoss ? 'var(--loss)' : 'var(--text-muted)'
                    }}>
                      <span style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>WK</span>
                      <span className="mono" style={{ fontSize: '16px', fontWeight: 900, lineHeight: 1 }}>{week.weekNumber}</span>
                    </div>

                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
                          Week {week.weekNumber}
                        </span>
                        <span style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          padding: '2px 7px',
                          borderRadius: 'var(--radius-xs)',
                          textTransform: 'uppercase',
                          background: isProfitable
                            ? 'var(--profit-subtle)'
                            : isLoss
                            ? 'var(--loss-subtle)'
                            : week.status === 'breakeven'
                            ? 'var(--warning-subtle)'
                            : 'var(--bg-input)',
                          color: isProfitable
                            ? 'var(--profit)'
                            : isLoss
                            ? 'var(--loss)'
                            : week.status === 'breakeven'
                            ? 'var(--warning)'
                            : 'var(--text-muted)'
                        }}>
                          {isProfitable ? 'Profitable Week' : isLoss ? 'Drawdown Week' : week.status === 'breakeven' ? 'Breakeven' : 'No Activity'}
                        </span>
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px', fontWeight: 600 }}>
                        {week.displayRange}
                      </div>
                    </div>
                  </div>

                  {/* Middle: Mini Daily Strip (Sun - Sat) */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: 'var(--bg-input)',
                    padding: '6px 10px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)'
                  }}>
                    {week.days.map((day, dIdx) => {
                      if (!day.isCurrentMonth) {
                        return (
                          <div
                            key={`off-${dIdx}`}
                            style={{
                              width: '32px',
                              height: '38px',
                              borderRadius: '6px',
                              background: 'transparent',
                              opacity: 0.2,
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '10px',
                              color: 'var(--text-muted)'
                            }}
                          >
                            <span>{day.dayName}</span>
                            <span style={{ fontSize: '9px' }}>-</span>
                          </div>
                        );
                      }

                      const hasTrades = Boolean(day.data && day.data.count > 0);
                      const isDayProfit = day.data && day.data.pnl > 0;
                      const isDayLoss = day.data && day.data.pnl < 0;

                      return (
                        <div
                          key={day.dateStr}
                          onClick={() => onSelectDateForReview(day.dateStr)}
                          title={`${day.dayName}, ${day.dateStr}: ${hasTrades ? formatCurrency(day.data?.pnl) + ` (${day.data?.count} trades)` : 'No trades taken'}. Click to review.`}
                          style={{
                            width: '36px',
                            height: '42px',
                            borderRadius: '6px',
                            background: hasTrades
                              ? isDayProfit
                                ? 'var(--profit-subtle)'
                                : isDayLoss
                                ? 'var(--loss-subtle)'
                                : 'var(--bg-card-alt)'
                              : 'rgba(255, 255, 255, 0.02)',
                            border: `1px solid ${
                              hasTrades
                                ? isDayProfit
                                  ? 'var(--profit-border)'
                                  : isDayLoss
                                  ? 'var(--loss-border)'
                                  : 'var(--border-color)'
                                : 'var(--border-subtle)'
                            }`,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'translateY(-2px)';
                            e.currentTarget.style.borderColor = 'var(--accent-primary)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'translateY(0)';
                            e.currentTarget.style.borderColor = hasTrades
                              ? isDayProfit
                                ? 'var(--profit-border)'
                                : isDayLoss
                                ? 'var(--loss-border)'
                                : 'var(--border-color)'
                              : 'var(--border-subtle)';
                          }}
                        >
                          <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                            {day.dayName}
                          </span>
                          <span className="mono" style={{
                            fontSize: '11px',
                            fontWeight: 800,
                            color: hasTrades
                              ? isDayProfit
                                ? 'var(--profit)'
                                : isDayLoss
                                ? 'var(--loss)'
                                : 'var(--text-primary)'
                              : 'var(--text-muted)'
                          }}>
                            {day.dayNum}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Right: Key Stats Summary & Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                    {/* Trades count & Win Rate */}
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                        Trades & Win %
                      </div>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px' }}>
                        {week.tradeCount > 0 ? (
                          <>
                            <span className="mono">{week.tradeCount}</span> <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 600 }}>({week.wins}W·{week.losses}L)</span> · <span style={{ color: week.winRate >= 50 ? 'var(--profit)' : 'var(--warning)' }}>{week.winRate.toFixed(0)}%</span>
                          </>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>0 Trades</span>
                        )}
                      </div>
                    </div>

                    {/* Net Weekly P&L */}
                    <div style={{ textAlign: 'right', minWidth: '110px' }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                        Weekly Net P&L
                      </div>
                      <div className="mono" style={{
                        fontSize: '18px',
                        fontWeight: 900,
                        color: isProfitable ? 'var(--profit)' : isLoss ? 'var(--loss)' : 'var(--text-muted)',
                        marginTop: '2px'
                      }}>
                        {formatCurrency(week.pnl)}
                      </div>
                    </div>

                    {/* Expand Toggle Button */}
                    <button
                      onClick={() => toggleWeekExpand(week.weekNumber)}
                      className="btn btn-secondary"
                      style={{ padding: '6px 12px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}
                      title={isExpanded ? 'Hide Details' : 'View Week Breakdown'}
                    >
                      {isExpanded ? 'Hide' : 'Details'}
                      {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                  </div>
                </div>

                {/* Expanded Deep-Dive Details */}
                {isExpanded && (
                  <div style={{
                    padding: '18px 20px',
                    background: 'var(--bg-input)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px'
                  }}>
                    {/* Deep-dive metrics bar */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                      gap: '12px'
                    }}>
                      <div style={{ background: 'var(--bg-card)', padding: '10px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                        <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Profit Factor</div>
                        <div className="mono" style={{ fontSize: '15px', fontWeight: 800, color: week.profitFactor >= 2 ? 'var(--profit)' : 'var(--text-primary)', marginTop: '2px' }}>
                          {week.profitFactor > 99 ? '∞' : week.profitFactor.toFixed(2)}
                        </div>
                      </div>

                      <div style={{ background: 'var(--bg-card)', padding: '10px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                        <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total R-Multiple</div>
                        <div className="mono" style={{ fontSize: '15px', fontWeight: 800, color: week.totalR >= 0 ? 'var(--profit)' : 'var(--loss)', marginTop: '2px' }}>
                          {formatRMultiple(week.totalR)}
                        </div>
                      </div>

                      <div style={{ background: 'var(--bg-card)', padding: '10px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                        <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Active Days</div>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                          <span style={{ color: 'var(--profit)', fontWeight: 800 }}>{week.greenDays} Green</span> / <span style={{ color: 'var(--loss)', fontWeight: 800 }}>{week.redDays} Red</span>
                        </div>
                      </div>

                      <div style={{ background: 'var(--bg-card)', padding: '10px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                        <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Top Traded Asset</div>
                        <div className="mono" style={{ fontSize: '14px', fontWeight: 800, color: 'var(--accent-primary)', marginTop: '2px' }}>
                          {week.topSymbol}
                        </div>
                      </div>

                      <div style={{ background: 'var(--bg-card)', padding: '10px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                        <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Best Trade</div>
                        <div className="mono" style={{ fontSize: '13px', fontWeight: 800, color: 'var(--profit)', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {week.bestTrade ? `${week.bestTrade.symbol} (+${formatCurrency(week.bestTrade.net_pnl).replace('+', '')})` : 'None'}
                        </div>
                      </div>
                    </div>

                    {/* Trades Table for this week */}
                    {week.trades.length > 0 ? (
                      <div style={{ overflowX: 'auto', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', background: 'var(--bg-card)' }}>
                          <thead>
                            <tr style={{ background: 'var(--bg-input)', borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                              <th style={{ padding: '8px 12px', fontWeight: 800, color: 'var(--text-muted)', fontSize: '10px', textTransform: 'uppercase' }}>Time</th>
                              <th style={{ padding: '8px 12px', fontWeight: 800, color: 'var(--text-muted)', fontSize: '10px', textTransform: 'uppercase' }}>Symbol</th>
                              <th style={{ padding: '8px 12px', fontWeight: 800, color: 'var(--text-muted)', fontSize: '10px', textTransform: 'uppercase' }}>Side</th>
                              <th style={{ padding: '8px 12px', fontWeight: 800, color: 'var(--text-muted)', fontSize: '10px', textTransform: 'uppercase' }}>Volume</th>
                              <th style={{ padding: '8px 12px', fontWeight: 800, color: 'var(--text-muted)', fontSize: '10px', textTransform: 'uppercase' }}>Strategy</th>
                              <th style={{ padding: '8px 12px', fontWeight: 800, color: 'var(--text-muted)', fontSize: '10px', textTransform: 'uppercase' }}>R-Multiple</th>
                              <th style={{ padding: '8px 12px', fontWeight: 800, color: 'var(--text-muted)', fontSize: '10px', textTransform: 'uppercase', textAlign: 'right' }}>Net P&L</th>
                            </tr>
                          </thead>
                          <tbody>
                            {week.trades.map((t, idx) => {
                              const tNet = Number(t.net_pnl) || 0;
                              const isWin = tNet > 0;
                              const isLoss = tNet < 0;

                              return (
                                <tr key={t.id || idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                                  <td className="mono" style={{ padding: '8px 12px', color: 'var(--text-secondary)', fontSize: '11px' }}>
                                    {t.close_time ? t.close_time.substring(5, 16) : '-'}
                                  </td>
                                  <td className="mono" style={{ padding: '8px 12px', fontWeight: 800, color: 'var(--text-primary)' }}>
                                    {t.symbol}
                                  </td>
                                  <td style={{ padding: '8px 12px' }}>
                                    <span className={`badge ${t.direction === 'BUY' ? 'badge-profit' : 'badge-loss'}`} style={{ fontSize: '10px', padding: '1px 6px' }}>
                                      {t.direction}
                                    </span>
                                  </td>
                                  <td className="mono" style={{ padding: '8px 12px', color: 'var(--text-secondary)' }}>
                                    {t.volume}
                                  </td>
                                  <td style={{ padding: '8px 12px', color: 'var(--text-secondary)', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {t.strategy_name || '-'}
                                  </td>
                                  <td className="mono" style={{ padding: '8px 12px', fontWeight: 700, color: t.r_multiple && t.r_multiple > 0 ? 'var(--profit)' : t.r_multiple && t.r_multiple < 0 ? 'var(--loss)' : 'var(--text-muted)' }}>
                                    {formatRMultiple(t.r_multiple)}
                                  </td>
                                  <td className="mono" style={{
                                    padding: '8px 12px',
                                    fontWeight: 800,
                                    textAlign: 'right',
                                    color: isWin ? 'var(--profit)' : isLoss ? 'var(--loss)' : 'var(--text-primary)'
                                  }}>
                                    {formatCurrency(tNet)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div style={{ textAlign: 'center', padding: '14px', color: 'var(--text-muted)', fontSize: '12px' }}>
                        No individual trades logged in this week.
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* PART 3: DAY OF THE WEEK ANALYSIS MATRIX */}
      {(activeAnalysisTab === 'all' || activeAnalysisTab === 'days') && (
        <div className="card" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BarChart3 size={18} color="var(--accent-primary)" />
              <h3 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
                Day of Week Edge Matrix ({monthName} {year})
              </h3>
            </div>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
              Performance breakdown from Monday through Friday
            </span>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
            gap: '12px'
          }}>
            {dayOfWeekStats.filter(d => d.dayIndex >= 1 && d.dayIndex <= 5).map(day => {
              const isProfit = day.pnl > 0;
              const isLoss = day.pnl < 0;

              return (
                <div
                  key={day.dayIndex}
                  style={{
                    background: 'var(--bg-input)',
                    border: `1px solid ${isProfit ? 'var(--profit-border)' : isLoss ? 'var(--loss-border)' : 'var(--border-subtle)'}`,
                    borderRadius: 'var(--radius-md)',
                    padding: '14px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        {day.dayName}
                      </span>
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 700 }}>
                        {day.tradeCount} {day.tradeCount === 1 ? 'trade' : 'trades'}
                      </span>
                    </div>

                    <div className="mono" style={{
                      fontSize: '18px',
                      fontWeight: 900,
                      color: isProfit ? 'var(--profit)' : isLoss ? 'var(--loss)' : 'var(--text-muted)',
                      marginTop: '6px'
                    }}>
                      {formatCurrency(day.pnl)}
                    </div>
                  </div>

                  <div style={{ marginTop: '12px', borderTop: '1px solid var(--border-subtle)', paddingTop: '8px', display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Win Rate:</span>
                    <span className="mono" style={{ fontWeight: 800, color: day.winRate >= 50 ? 'var(--profit)' : day.tradeCount > 0 ? 'var(--loss)' : 'var(--text-muted)' }}>
                      {day.tradeCount > 0 ? `${day.winRate.toFixed(0)}%` : '-'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PART 4: COMPLETE MONTH TRADES LIST TAB */}
      {activeAnalysisTab === 'trades' && (
        <div className="card" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
              All Trades Closed in {monthName} {year} ({trades.length})
            </h3>
            <span className="mono" style={{ fontSize: '14px', fontWeight: 800, color: monthlyMetrics.totalPnl >= 0 ? 'var(--profit)' : 'var(--loss)' }}>
              Net: {formatCurrency(monthlyMetrics.totalPnl)}
            </span>
          </div>

          {trades.length > 0 ? (
            <div style={{ overflowX: 'auto', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-input)', borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                    <th style={{ padding: '10px 14px', fontWeight: 800, color: 'var(--text-muted)', fontSize: '10px', textTransform: 'uppercase' }}>Close Time</th>
                    <th style={{ padding: '10px 14px', fontWeight: 800, color: 'var(--text-muted)', fontSize: '10px', textTransform: 'uppercase' }}>Symbol</th>
                    <th style={{ padding: '10px 14px', fontWeight: 800, color: 'var(--text-muted)', fontSize: '10px', textTransform: 'uppercase' }}>Side</th>
                    <th style={{ padding: '10px 14px', fontWeight: 800, color: 'var(--text-muted)', fontSize: '10px', textTransform: 'uppercase' }}>Volume</th>
                    <th style={{ padding: '10px 14px', fontWeight: 800, color: 'var(--text-muted)', fontSize: '10px', textTransform: 'uppercase' }}>Strategy</th>
                    <th style={{ padding: '10px 14px', fontWeight: 800, color: 'var(--text-muted)', fontSize: '10px', textTransform: 'uppercase' }}>R-Multiple</th>
                    <th style={{ padding: '10px 14px', fontWeight: 800, color: 'var(--text-muted)', fontSize: '10px', textTransform: 'uppercase', textAlign: 'right' }}>Net P&L</th>
                  </tr>
                </thead>
                <tbody>
                  {trades.map((t, idx) => {
                    const tNet = Number(t.net_pnl) || 0;
                    const isWin = tNet > 0;
                    const isLoss = tNet < 0;

                    return (
                      <tr key={t.id || idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td className="mono" style={{ padding: '10px 14px', color: 'var(--text-secondary)', fontSize: '11px' }}>
                          {t.close_time || '-'}
                        </td>
                        <td className="mono" style={{ padding: '10px 14px', fontWeight: 800, color: 'var(--text-primary)' }}>
                          {t.symbol}
                        </td>
                        <td style={{ padding: '10px 14px' }}>
                          <span className={`badge ${t.direction === 'BUY' ? 'badge-profit' : 'badge-loss'}`} style={{ fontSize: '10px', padding: '2px 8px' }}>
                            {t.direction}
                          </span>
                        </td>
                        <td className="mono" style={{ padding: '10px 14px', color: 'var(--text-secondary)' }}>
                          {t.volume}
                        </td>
                        <td style={{ padding: '10px 14px', color: 'var(--text-secondary)' }}>
                          {t.strategy_name || '-'}
                        </td>
                        <td className="mono" style={{ padding: '10px 14px', fontWeight: 700, color: t.r_multiple && t.r_multiple > 0 ? 'var(--profit)' : t.r_multiple && t.r_multiple < 0 ? 'var(--loss)' : 'var(--text-muted)' }}>
                          {formatRMultiple(t.r_multiple)}
                        </td>
                        <td className="mono" style={{
                          padding: '10px 14px',
                          fontWeight: 800,
                          textAlign: 'right',
                          color: isWin ? 'var(--profit)' : isLoss ? 'var(--loss)' : 'var(--text-primary)'
                        }}>
                          {formatCurrency(tNet)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)', fontSize: '13px' }}>
              No trades recorded in {monthName} {year}.
            </div>
          )}
        </div>
      )}

    </div>
  );
};
