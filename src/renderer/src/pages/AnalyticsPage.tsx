import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Target, 
  Clock, 
  Calendar, 
  ArrowUpRight, 
  ArrowDownRight, 
  AlertOctagon, 
  ShieldCheck,
  TrendingUp,
  Percent,
  Award,
  Layers,
  Wallet,
  Shield
} from 'lucide-react';
import { useAccount } from '../context/AccountContext';
import { TradeFilters } from '../types';
import { formatCurrency, formatPercent, formatRMultiple } from '../utils/formatters';
import { isPropFailed } from '../utils/propStatus';

export const AnalyticsPage: React.FC = () => {
  const { personalAccounts, fundedAccounts, selectedTarget, setSelectedTarget, globalRefreshKey } = useAccount();

  const [activeTab, setActiveTab] = useState<'symbols' | 'strategies' | 'rules' | 'direction' | 'sessions' | 'day_of_week' | 'mistakes'>('symbols');

  const [symbolStats, setSymbolStats] = useState<any[]>([]);
  const [directionStats, setDirectionStats] = useState<any>({ BUY: null, SELL: null });
  const [sessionStats, setSessionStats] = useState<any[]>([]);
  const [dayStats, setDayStats] = useState<any[]>([]);
  const [mistakeStats, setMistakeStats] = useState<any[]>([]);
  const [strategies, setStrategies] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!window.tradingJournal) return;

    const loadAnalytics = async () => {
      setIsLoading(true);
      try {
        const filter: TradeFilters = {};
        if (selectedTarget.type === 'personal') {
          filter.accountId = selectedTarget.accountId;
        } else if (selectedTarget.type === 'phase') {
          filter.fundedPhaseId = selectedTarget.phaseId;
        }

        const [symbols, directions, sessions, days, mistakes, strats] = await Promise.all([
          window.tradingJournal.trades.getSymbolStats(filter),
          window.tradingJournal.trades.getDirectionStats(filter),
          window.tradingJournal.trades.getSessionStats(filter),
          window.tradingJournal.trades.getDayOfWeekStats(filter),
          window.tradingJournal.trades.getMistakeStats(filter),
          window.tradingJournal.strategies.getAll(filter)
        ]);

        setSymbolStats(symbols);
        setDirectionStats(directions);
        setSessionStats(sessions);
        setDayStats(days);
        setMistakeStats(mistakes);
        setStrategies(strats);
      } catch (err) {
        console.error('Error loading analytics:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadAnalytics();
  }, [selectedTarget, globalRefreshKey]);

  return (
    <div className="page-body">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.02em' }}>Trade Analytics & Edge Discovery</h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
            Uncover deep statistical edges across instruments, setups, session timing, and execution discipline.
          </p>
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
              Edge Analytics For:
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
              {selectedTarget.account.account_number && ` · #${selectedTarget.account.account_number}`}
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

      {/* Analytics Tabs */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '6px',
        marginBottom: '22px',
        background: 'var(--bg-input)',
        padding: '5px',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-color)',
        width: 'fit-content'
      }}>
        {[
          { id: 'symbols', label: 'Symbols', icon: BarChart3 },
          { id: 'strategies', label: 'Strategies', icon: Target },
          { id: 'rules', label: 'Rule Adherence', icon: ShieldCheck },
          { id: 'direction', label: 'Side (Long vs Short)', icon: ArrowUpRight },
          { id: 'sessions', label: 'Trading Sessions', icon: Clock },
          { id: 'day_of_week', label: 'Day of Week', icon: Calendar },
          { id: 'mistakes', label: 'Mistake Cost Matrix', icon: AlertOctagon },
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
                padding: '6px 14px',
                borderRadius: 'var(--radius-md)'
              }}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Symbols Analytics */}
      {activeTab === 'symbols' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Visual Cards Row for Top 3 Symbols */}
          {symbolStats.length > 0 && (
            <div className="grid-cols-3">
              {symbolStats.slice(0, 3).map((sym, i) => (
                <div key={sym.symbol} className="card" style={{ padding: '18px 20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <span style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>{sym.symbol}</span>
                    <span className="badge badge-blue">Rank #{i + 1}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Net P&L</div>
                      <div className="mono" style={{ fontSize: '20px', fontWeight: 800, color: sym.net_pnl >= 0 ? 'var(--profit)' : 'var(--loss)' }}>
                        {formatCurrency(sym.net_pnl)}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Win Rate</div>
                      <div className="mono" style={{ fontSize: '16px', fontWeight: 800, color: sym.win_rate >= 50 ? 'var(--profit)' : 'var(--loss)' }}>
                        {formatPercent(sym.win_rate)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                Instrument Performance Breakdown
              </h3>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                {symbolStats.length} Symbols Traded
              </span>
            </div>

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Symbol</th>
                    <th>Trades</th>
                    <th>Win Rate</th>
                    <th>Net P&L</th>
                    <th>Avg P&L / Trade</th>
                    <th>Avg R</th>
                    <th>P&L Bar Ratio</th>
                  </tr>
                </thead>
                <tbody>
                  {symbolStats.map(s => {
                    const isProfit = s.net_pnl >= 0;
                    return (
                      <tr key={s.symbol}>
                        <td style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text-primary)' }}>{s.symbol}</td>
                        <td className="mono">{s.trade_count}</td>
                        <td>
                          <span className="mono" style={{ fontWeight: 700, color: s.win_rate >= 50 ? 'var(--profit)' : 'var(--loss)' }}>
                            {formatPercent(s.win_rate)} ({s.wins}W / {s.losses}L)
                          </span>
                        </td>
                        <td className="mono" style={{ fontWeight: 800, color: isProfit ? 'var(--profit)' : 'var(--loss)' }}>
                          {formatCurrency(s.net_pnl)}
                        </td>
                        <td className="mono" style={{ color: s.avg_pnl >= 0 ? 'var(--profit)' : 'var(--loss)' }}>
                          {formatCurrency(s.avg_pnl)}
                        </td>
                        <td className="mono" style={{ fontWeight: 700 }}>
                          {formatRMultiple(s.avg_r)}
                        </td>
                        <td style={{ width: '140px' }}>
                          <div style={{ height: '6px', backgroundColor: 'var(--bg-input)', borderRadius: '3px', overflow: 'hidden' }}>
                            <div style={{
                              width: `${Math.min(100, Math.max(10, s.win_rate))}%`,
                              height: '100%',
                              backgroundColor: isProfit ? 'var(--profit)' : 'var(--loss)',
                              borderRadius: '3px'
                            }} />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Strategy Analytics */}
      {activeTab === 'strategies' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="card">
            <h3 style={{ fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: '16px' }}>
              Strategy Performance Comparison
            </h3>

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Strategy Name</th>
                    <th>Rules</th>
                    <th>Trades</th>
                    <th>Win Rate</th>
                    <th>Net P&L</th>
                    <th>Profit Factor</th>
                    <th>Avg R</th>
                    <th>Rule Adherence</th>
                    <th>Top Asset</th>
                  </tr>
                </thead>
                <tbody>
                  {strategies.map(st => (
                    <tr key={st.id}>
                      <td style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{st.name}</td>
                      <td className="mono">{st.rules?.length || 0}</td>
                      <td className="mono">{st.trade_count || 0}</td>
                      <td className="mono" style={{ fontWeight: 700, color: (st.win_rate || 0) >= 50 ? 'var(--profit)' : 'var(--loss)' }}>
                        {formatPercent(st.win_rate)}
                      </td>
                      <td className="mono" style={{ fontWeight: 800, color: (st.net_pnl || 0) >= 0 ? 'var(--profit)' : 'var(--loss)' }}>
                        {formatCurrency(st.net_pnl)}
                      </td>
                      <td className="mono">{st.profit_factor ? st.profit_factor.toFixed(2) : '-'}</td>
                      <td className="mono">{formatRMultiple(st.avg_r)}</td>
                      <td className="mono" style={{ fontWeight: 700, color: (st.avg_rule_compliance || 0) >= 80 ? 'var(--profit)' : 'var(--warning)' }}>
                        {formatPercent(st.avg_rule_compliance)}
                      </td>
                      <td style={{ fontSize: '12px' }}>{st.best_symbol || 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Rule Compliance Deep Dive */}
      {activeTab === 'rules' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="grid-cols-2">
            {strategies.map(st => (
              <div key={st.id} className="card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 800 }}>{st.name}</h3>
                  <span className="badge badge-blue">Compliance: {formatPercent(st.avg_rule_compliance)}</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                  {/* All Rules Followed */}
                  <div style={{ padding: '14px', background: 'var(--profit-subtle)', border: '1px solid var(--profit-border)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--profit)', marginBottom: '4px' }}>
                      ✓ All Rules Followed ({st.all_rules_followed_count || 0})
                    </div>
                    <div className="mono" style={{ fontSize: '20px', fontWeight: 800, color: 'var(--profit)' }}>
                      {formatCurrency(st.all_rules_followed_pnl)}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      Win Rate: <span className="mono" style={{ fontWeight: 700 }}>{formatPercent(st.all_rules_followed_win_rate)}</span>
                    </div>
                  </div>

                  {/* Rules Violated */}
                  <div style={{ padding: '14px', background: 'var(--loss-subtle)', border: '1px solid var(--loss-border)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--loss)', marginBottom: '4px' }}>
                      ✕ Rules Violated ({st.rules_violated_count || 0})
                    </div>
                    <div className="mono" style={{ fontSize: '20px', fontWeight: 800, color: 'var(--loss)' }}>
                      {formatCurrency(st.rules_violated_pnl)}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      Win Rate: <span className="mono" style={{ fontWeight: 700 }}>{formatPercent(st.rules_violated_win_rate)}</span>
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Most Frequently Violated Rule: <strong style={{ color: 'var(--loss)' }}>{st.most_violated_rule || 'None (100% adherence)'}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Long vs Short Direction Comparison */}
      {activeTab === 'direction' && (
        <div className="grid-cols-2">
          {/* BUY */}
          <div className="card" style={{ borderColor: 'var(--profit-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'var(--profit-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--profit)', border: '1px solid var(--profit-border)' }}>
                <ArrowUpRight size={20} strokeWidth={2.5} />
              </div>
              <div>
                <h3 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--profit)' }}>BUY / Long Positions</h3>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{directionStats.BUY?.trade_count || 0} Executed Trades</span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="card" style={{ padding: '14px', background: 'var(--bg-card-alt)' }}>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Net P&L</div>
                <div className="mono" style={{ fontSize: '20px', fontWeight: 800, color: (directionStats.BUY?.net_pnl || 0) >= 0 ? 'var(--profit)' : 'var(--loss)', marginTop: '2px' }}>
                  {formatCurrency(directionStats.BUY?.net_pnl)}
                </div>
              </div>
              <div className="card" style={{ padding: '14px', background: 'var(--bg-card-alt)' }}>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Win Rate</div>
                <div className="mono" style={{ fontSize: '20px', fontWeight: 800, marginTop: '2px' }}>
                  {formatPercent(directionStats.BUY?.win_rate)}
                </div>
              </div>
              <div className="card" style={{ padding: '14px', background: 'var(--bg-card-alt)' }}>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Profit Factor</div>
                <div className="mono" style={{ fontSize: '20px', fontWeight: 800, marginTop: '2px' }}>
                  {directionStats.BUY?.profit_factor ? directionStats.BUY.profit_factor.toFixed(2) : '-'}
                </div>
              </div>
              <div className="card" style={{ padding: '14px', background: 'var(--bg-card-alt)' }}>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Average R</div>
                <div className="mono" style={{ fontSize: '20px', fontWeight: 800, marginTop: '2px' }}>
                  {formatRMultiple(directionStats.BUY?.avg_r)}
                </div>
              </div>
            </div>
          </div>

          {/* SELL */}
          <div className="card" style={{ borderColor: 'var(--loss-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'var(--loss-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--loss)', border: '1px solid var(--loss-border)' }}>
                <ArrowDownRight size={20} strokeWidth={2.5} />
              </div>
              <div>
                <h3 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--loss)' }}>SELL / Short Positions</h3>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{directionStats.SELL?.trade_count || 0} Executed Trades</span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="card" style={{ padding: '14px', background: 'var(--bg-card-alt)' }}>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Net P&L</div>
                <div className="mono" style={{ fontSize: '20px', fontWeight: 800, color: (directionStats.SELL?.net_pnl || 0) >= 0 ? 'var(--profit)' : 'var(--loss)', marginTop: '2px' }}>
                  {formatCurrency(directionStats.SELL?.net_pnl)}
                </div>
              </div>
              <div className="card" style={{ padding: '14px', background: 'var(--bg-card-alt)' }}>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Win Rate</div>
                <div className="mono" style={{ fontSize: '20px', fontWeight: 800, marginTop: '2px' }}>
                  {formatPercent(directionStats.SELL?.win_rate)}
                </div>
              </div>
              <div className="card" style={{ padding: '14px', background: 'var(--bg-card-alt)' }}>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Profit Factor</div>
                <div className="mono" style={{ fontSize: '20px', fontWeight: 800, marginTop: '2px' }}>
                  {directionStats.SELL?.profit_factor ? directionStats.SELL.profit_factor.toFixed(2) : '-'}
                </div>
              </div>
              <div className="card" style={{ padding: '14px', background: 'var(--bg-card-alt)' }}>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Average R</div>
                <div className="mono" style={{ fontSize: '20px', fontWeight: 800, marginTop: '2px' }}>
                  {formatRMultiple(directionStats.SELL?.avg_r)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Session Analytics */}
      {activeTab === 'sessions' && (
        <div className="card">
          <h3 style={{ fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: '16px' }}>
            Performance by Trading Session
          </h3>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Session</th>
                  <th>Trades</th>
                  <th>Win Rate</th>
                  <th>Net P&L</th>
                  <th>Wins / Losses</th>
                  <th>Avg R</th>
                </tr>
              </thead>
              <tbody>
                {sessionStats.map(s => (
                  <tr key={s.session}>
                    <td style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{s.session}</td>
                    <td className="mono">{s.trade_count}</td>
                    <td className="mono" style={{ fontWeight: 700, color: s.win_rate >= 50 ? 'var(--profit)' : 'var(--loss)' }}>
                      {formatPercent(s.win_rate)}
                    </td>
                    <td className="mono" style={{ fontWeight: 800, color: s.net_pnl >= 0 ? 'var(--profit)' : 'var(--loss)' }}>
                      {formatCurrency(s.net_pnl)}
                    </td>
                    <td>{s.wins}W / {s.losses}L</td>
                    <td className="mono">{formatRMultiple(s.avg_r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 6: Day of Week Analytics */}
      {activeTab === 'day_of_week' && (
        <div className="card">
          <h3 style={{ fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: '16px' }}>
            Performance by Day of Week
          </h3>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Trades</th>
                  <th>Win Rate</th>
                  <th>Net P&L</th>
                  <th>Wins / Losses</th>
                  <th>Avg R</th>
                </tr>
              </thead>
              <tbody>
                {dayStats.map(d => (
                  <tr key={d.day_index}>
                    <td style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{d.day_name}</td>
                    <td className="mono">{d.trade_count}</td>
                    <td className="mono" style={{ fontWeight: 700, color: d.win_rate >= 50 ? 'var(--profit)' : 'var(--loss)' }}>
                      {formatPercent(d.win_rate)}
                    </td>
                    <td className="mono" style={{ fontWeight: 800, color: d.net_pnl >= 0 ? 'var(--profit)' : 'var(--loss)' }}>
                      {formatCurrency(d.net_pnl)}
                    </td>
                    <td>{d.wins}W / {d.losses}L</td>
                    <td className="mono">{formatRMultiple(d.avg_r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 7: Mistakes & Psychology */}
      {activeTab === 'mistakes' && (
        <div className="card">
          <h3 style={{ fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--loss)', marginBottom: '16px' }}>
            Cost of Execution Mistakes & Bad Habits
          </h3>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Mistake Type</th>
                  <th>Occurrences</th>
                  <th>Total P&L Impact</th>
                  <th>Avg Cost / Mistake</th>
                  <th>Win Rate When Made</th>
                </tr>
              </thead>
              <tbody>
                {mistakeStats.length > 0 ? (
                  mistakeStats.map(m => (
                    <tr key={m.mistake_name}>
                      <td style={{ fontWeight: 800, color: 'var(--loss)' }}>{m.mistake_name}</td>
                      <td className="mono">{m.occurrence_count}</td>
                      <td className="mono" style={{ fontWeight: 800, color: m.total_pnl >= 0 ? 'var(--profit)' : 'var(--loss)' }}>
                        {formatCurrency(m.total_pnl)}
                      </td>
                      <td className="mono" style={{ color: m.avg_pnl >= 0 ? 'var(--profit)' : 'var(--loss)' }}>
                        {formatCurrency(m.avg_pnl)}
                      </td>
                      <td className="mono">{formatPercent(m.win_rate)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                      No mistakes recorded yet. Keep up the high discipline!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
