import React, { useState, useEffect } from 'react';
import { TradeTable } from '../components/trades/TradeTable';
import { TradeGrid } from '../components/trades/TradeGrid';
import { TradeFiltersBar } from '../components/trades/TradeFiltersBar';
import { TradeReviewModal } from '../components/trades/TradeReviewModal';
import { useAccount } from '../context/AccountContext';
import { Trade, TradeFilters, Strategy, FundedPhase } from '../types';
import { Plus, Download, Wallet, Shield, Layers, LayoutGrid, Table, Loader2, Check } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import { isPropFailed } from '../utils/propStatus';

const BATCH_LIMIT = 20;

interface TradesPageProps {
  onOpenAddTrade: () => void;
}

export const TradesPage: React.FC<TradesPageProps> = ({ onOpenAddTrade }) => {
  const { personalAccounts, fundedAccounts, selectedTarget, setSelectedTarget, globalRefreshKey, triggerGlobalRefresh } = useAccount();

  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [trades, setTrades] = useState<Trade[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [totalNetPnl, setTotalNetPnl] = useState<number>(0);
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [filters, setFilters] = useState<TradeFilters>({
    limit: BATCH_LIMIT,
    offset: 0,
    sortBy: 'close_time',
    sortOrder: 'DESC'
  });

  const [activeReviewTradeId, setActiveReviewTradeId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);

  // Load strategies for filter dropdown
  useEffect(() => {
    if (!window.tradingJournal) return;
    window.tradingJournal.strategies.getAll().then(setStrategies);
  }, [globalRefreshKey]);

  // Initial load or filter change - resets trades list
  useEffect(() => {
    if (!window.tradingJournal) return;

    let isMounted = true;
    const loadInitialTrades = async () => {
      setIsLoading(true);
      try {
        const queryFilter: TradeFilters = { 
          ...filters, 
          limit: BATCH_LIMIT, 
          offset: 0 
        };
        if (selectedTarget.type === 'personal') {
          queryFilter.accountId = selectedTarget.accountId;
        } else if (selectedTarget.type === 'phase') {
          queryFilter.fundedPhaseId = selectedTarget.phaseId;
        }

        const [res, stats] = await Promise.all([
          window.tradingJournal.trades.getAll(queryFilter),
          window.tradingJournal.trades.getOverviewStats(queryFilter)
        ]);

        if (isMounted) {
          setTrades(res.trades);
          setTotalCount(res.total);
          setTotalNetPnl(stats.net_pnl);
        }
      } catch (err) {
        console.error('Error fetching initial trades:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadInitialTrades();

    return () => {
      isMounted = false;
    };
  }, [selectedTarget, filters, globalRefreshKey]);

  // Load More handler: fetches next batch of 20 and appends to current list
  const handleLoadMore = async () => {
    if (isLoadingMore || trades.length >= totalCount || !window.tradingJournal) return;

    setIsLoadingMore(true);
    try {
      const queryFilter: TradeFilters = {
        ...filters,
        limit: BATCH_LIMIT,
        offset: trades.length
      };
      if (selectedTarget.type === 'personal') {
        queryFilter.accountId = selectedTarget.accountId;
      } else if (selectedTarget.type === 'phase') {
        queryFilter.fundedPhaseId = selectedTarget.phaseId;
      }

      const res = await window.tradingJournal.trades.getAll(queryFilter);
      if (res && res.trades) {
        setTrades(prev => {
          const existingIds = new Set(prev.map(t => t.id));
          const newTrades = res.trades.filter(t => !existingIds.has(t.id));
          return [...prev, ...newTrades];
        });
        setTotalCount(res.total);
      }
    } catch (err) {
      console.error('Error loading more trades:', err);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleExportCsv = async () => {
    if (!window.tradingJournal) return;
    let accId: string | undefined;
    let phaseId: string | undefined;
    if (selectedTarget.type === 'personal') accId = selectedTarget.accountId;
    if (selectedTarget.type === 'phase') phaseId = selectedTarget.phaseId;

    const res = await window.tradingJournal.export.csv('trades', accId, phaseId);
    if (res && res.success) {
      alert(`Exported ${res.rowsCount} trade rows to CSV successfully!`);
    }
  };

  const percentLoaded = totalCount > 0 ? Math.min(100, Math.round((trades.length / totalCount) * 100)) : 100;
  const hasMore = trades.length < totalCount;

  return (
    <div className="page-body">
      {/* Top Header & Quick Actions */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.02em' }}>Trade History & Journal</h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
            Audited trade log with interactive chart previews, strategy adherence, and full journal reviews.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {/* View Mode Switcher: Grid vs Table */}
          <div style={{ 
            display: 'flex', 
            background: 'var(--bg-card)', 
            border: '1px solid var(--border-color)', 
            borderRadius: 'var(--radius-md)', 
            padding: '2px' 
          }}>
            <button
              onClick={() => setViewMode('grid')}
              className={`btn ${viewMode === 'grid' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ fontSize: '12px', padding: '5px 12px', gap: '5px', borderRadius: 'var(--radius-sm)' }}
              title="Card Grid View (4 per line)"
            >
              <LayoutGrid size={14} />
              <span>Grid</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`btn ${viewMode === 'table' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ fontSize: '12px', padding: '5px 12px', gap: '5px', borderRadius: 'var(--radius-sm)' }}
              title="Compact Table View"
            >
              <Table size={14} />
              <span>Table</span>
            </button>
          </div>

          <button onClick={handleExportCsv} className="btn btn-secondary" style={{ fontSize: '12px' }}>
            <Download size={14} />
            <span>Export CSV</span>
          </button>

          <button onClick={onOpenAddTrade} className="btn btn-primary" style={{ fontSize: '12px', padding: '8px 16px', gap: '6px' }}>
            <Plus size={15} strokeWidth={2.5} />
            <span>Add Trade</span>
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
        padding: '12px 18px',
        marginBottom: '16px',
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

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em' }}>
              Viewing Journal For:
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
                {fundedAccounts.flatMap(fa => (fa.phases || []).map((p: FundedPhase) => {
                  const isFail = isPropFailed(p.status, p.is_rule_breached) || isPropFailed(fa.status);
                  return (
                    <option key={p.id} value={`phase:${p.id}`}>
                      {fa.name} · {p.name} {isFail ? '[FAILED]' : ''}
                    </option>
                  );
                }))}
              </optgroup>
            </select>
          </div>
        </div>

        {/* Total Scoped Metrics */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', fontSize: '12px' }}>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Matching Trades: </span>
            <strong className="mono" style={{ color: 'var(--text-primary)' }}>{totalCount}</strong>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Net Realized P&L: </span>
            <strong className="mono" style={{ color: totalNetPnl >= 0 ? 'var(--profit)' : 'var(--loss)' }}>
              {formatCurrency(totalNetPnl)}
            </strong>
          </div>
        </div>
      </div>

      {/* Multi-Criteria Filters Bar */}
      <TradeFiltersBar
        filters={filters}
        onFilterChange={setFilters}
        strategies={strategies}
      />

      {/* Main Trade Logs Display: Grid (Square Boxes) or Table */}
      {isLoading && trades.length === 0 ? (
        <div style={{ padding: '64px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          <Loader2 size={28} className="spin" style={{ margin: '0 auto 12px auto', color: 'var(--accent-primary)' }} />
          <p style={{ fontSize: '14px', fontWeight: 600 }}>Loading trade journal records...</p>
        </div>
      ) : viewMode === 'grid' ? (
        <TradeGrid
          trades={trades}
          onOpenReview={(id) => setActiveReviewTradeId(id)}
          onDeleteTrade={async (id) => {
            if (confirm('Delete this trade record and its associated screenshot?')) {
              await window.tradingJournal.trades.delete(id);
              triggerGlobalRefresh();
            }
          }}
        />
      ) : (
        <TradeTable
          trades={trades}
          onOpenReview={(id) => setActiveReviewTradeId(id)}
          onDeleteTrade={async (id) => {
            if (confirm('Delete this trade record and its associated screenshot?')) {
              await window.tradingJournal.trades.delete(id);
              triggerGlobalRefresh();
            }
          }}
        />
      )}

      {/* Load More Pagination Section (Limit 20) */}
      {totalCount > 0 && (
        <div className="trade-load-more-container">
          <div className="trade-load-more-info">
            <span>
              Showing <strong style={{ color: 'var(--text-primary)' }}>{trades.length}</strong> of{' '}
              <strong style={{ color: 'var(--text-primary)' }}>{totalCount}</strong> trades
            </span>
            <div className="trade-load-more-progress">
              <div className="trade-load-more-bar-fill" style={{ width: `${percentLoaded}%` }} />
            </div>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>({percentLoaded}%)</span>
          </div>

          {hasMore ? (
            <button
              onClick={handleLoadMore}
              disabled={isLoadingMore}
              className="btn btn-primary trade-load-more-btn"
            >
              {isLoadingMore ? (
                <>
                  <Loader2 size={16} className="spin" />
                  <span>Loading next 20 trades...</span>
                </>
              ) : (
                <>
                  <Plus size={16} strokeWidth={2.5} />
                  <span>Load More Trades ({Math.min(BATCH_LIMIT, totalCount - trades.length)} remaining)</span>
                </>
              )}
            </button>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--profit)', fontSize: '12px', fontWeight: 700 }}>
              <Check size={14} />
              <span>All {totalCount} trade records loaded</span>
            </div>
          )}
        </div>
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

