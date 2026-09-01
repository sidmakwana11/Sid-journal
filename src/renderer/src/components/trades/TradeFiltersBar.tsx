import React from 'react';
import { Search, RotateCcw, Filter, CheckCircle2, AlertTriangle, ArrowUpRight, ArrowDownRight, X } from 'lucide-react';
import { TradeFilters, Strategy } from '../../types';

interface TradeFiltersBarProps {
  filters: TradeFilters;
  onFilterChange: (newFilters: TradeFilters) => void;
  strategies: Strategy[];
}

export const TradeFiltersBar: React.FC<TradeFiltersBarProps> = ({
  filters,
  onFilterChange,
  strategies
}) => {
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onFilterChange({ ...filters, search: e.target.value, offset: 0 });
  };

  const handleSelect = (key: keyof TradeFilters, val: any) => {
    onFilterChange({ ...filters, [key]: val || undefined, offset: 0 });
  };

  const handleQuickPreset = (preset: 'all' | 'unreviewed' | 'winners' | 'losers' | 'buys' | 'sells') => {
    if (preset === 'all') {
      onFilterChange({
        limit: filters.limit || 20,
        offset: 0,
        sortBy: 'close_time',
        sortOrder: 'DESC'
      });
    } else if (preset === 'unreviewed') {
      onFilterChange({ ...filters, reviewStatus: 'unreviewed', winLoss: undefined, direction: undefined, offset: 0 });
    } else if (preset === 'winners') {
      onFilterChange({ ...filters, winLoss: 'WIN', offset: 0 });
    } else if (preset === 'losers') {
      onFilterChange({ ...filters, winLoss: 'LOSS', offset: 0 });
    } else if (preset === 'buys') {
      onFilterChange({ ...filters, direction: 'BUY', offset: 0 });
    } else if (preset === 'sells') {
      onFilterChange({ ...filters, direction: 'SELL', offset: 0 });
    }
  };

  const handleReset = () => {
    onFilterChange({
      limit: filters.limit || 20,
      offset: 0,
      sortBy: 'close_time',
      sortOrder: 'DESC'
    });
  };

  const isFiltered = Boolean(
    filters.search ||
    filters.direction ||
    filters.winLoss ||
    filters.reviewStatus ||
    filters.strategyId ||
    filters.session
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '18px' }}>
      {/* Quick Filter Presets Ribbon */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflowX: 'auto', paddingBottom: '2px' }}>
        <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.06em', marginRight: '4px' }}>
          Quick Filter:
        </span>
        <button
          onClick={() => handleQuickPreset('all')}
          className={`btn ${!isFiltered ? 'btn-primary' : 'btn-secondary'}`}
          style={{ fontSize: '11px', padding: '4px 10px' }}
        >
          All Trades
        </button>
        <button
          onClick={() => handleQuickPreset('unreviewed')}
          className={`btn ${filters.reviewStatus === 'unreviewed' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ fontSize: '11px', padding: '4px 10px' }}
        >
          ⏳ Unreviewed
        </button>
        <button
          onClick={() => handleQuickPreset('winners')}
          className={`btn ${filters.winLoss === 'WIN' ? 'btn-success' : 'btn-secondary'}`}
          style={{ fontSize: '11px', padding: '4px 10px' }}
        >
          🟢 Winners Only
        </button>
        <button
          onClick={() => handleQuickPreset('losers')}
          className={`btn ${filters.winLoss === 'LOSS' ? 'btn-danger' : 'btn-secondary'}`}
          style={{ fontSize: '11px', padding: '4px 10px' }}
        >
          🔴 Losers Only
        </button>
        <button
          onClick={() => handleQuickPreset('buys')}
          className={`btn ${filters.direction === 'BUY' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ fontSize: '11px', padding: '4px 10px' }}
        >
          ▲ Longs (BUY)
        </button>
        <button
          onClick={() => handleQuickPreset('sells')}
          className={`btn ${filters.direction === 'SELL' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ fontSize: '11px', padding: '4px 10px' }}
        >
          ▼ Shorts (SELL)
        </button>
      </div>

      {/* Multi-Criteria Filters Bar */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '10px',
        padding: '14px 18px',
        background: 'var(--bg-card)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-lg)'
      }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: '1 1 220px', minWidth: '190px' }}>
          <Search size={14} color={filters.search ? 'var(--accent-primary)' : 'var(--text-muted)'} style={{ position: 'absolute', left: '10px', top: '12px', transition: 'color 0.2s ease' }} />
          <input
            type="text"
            placeholder="Search symbol, setup, notes, ID..."
            value={filters.search || ''}
            onChange={handleSearchChange}
            className="input"
            style={{
              paddingLeft: '32px',
              paddingRight: filters.search ? '28px' : '10px',
              borderColor: filters.search ? 'var(--accent-primary)' : undefined,
              boxShadow: filters.search ? '0 0 10px var(--accent-glow)' : undefined
            }}
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onFilterChange({ ...filters, search: '', offset: 0 })}
              style={{
                position: 'absolute',
                right: '8px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: '2px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              title="Clear Search"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Review Status */}
        <select
          value={filters.reviewStatus || ''}
          onChange={(e) => handleSelect('reviewStatus', e.target.value)}
          className="select"
          style={{ width: 'auto', minWidth: '130px' }}
        >
          <option value="">Status: All</option>
          <option value="unreviewed">⏳ Unreviewed</option>
          <option value="reviewed">✓ Reviewed</option>
        </select>

        {/* Win / Loss */}
        <select
          value={filters.winLoss || ''}
          onChange={(e) => handleSelect('winLoss', e.target.value)}
          className="select"
          style={{ width: 'auto', minWidth: '120px' }}
        >
          <option value="">Outcome: All</option>
          <option value="WIN">🟢 Winners</option>
          <option value="LOSS">🔴 Losers</option>
          <option value="BE">⚪ Breakeven</option>
        </select>

        {/* Strategy */}
        <select
          value={filters.strategyId || ''}
          onChange={(e) => handleSelect('strategyId', e.target.value)}
          className="select"
          style={{ width: 'auto', minWidth: '160px' }}
        >
          <option value="">Strategy: All</option>
          {strategies.map(s => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>

        {/* Session */}
        <select
          value={filters.session || ''}
          onChange={(e) => handleSelect('session', e.target.value)}
          className="select"
          style={{ width: 'auto', minWidth: '130px' }}
        >
          <option value="">Session: All</option>
          <option value="Asian">Asian</option>
          <option value="London">London</option>
          <option value="New York">New York</option>
          <option value="Custom">Custom</option>
        </select>

        {/* Reset Filter Button */}
        {isFiltered && (
          <button
            onClick={handleReset}
            className="btn btn-ghost"
            style={{ fontSize: '12px', padding: '6px 10px', color: 'var(--loss)' }}
            title="Reset all active filters"
          >
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>
        )}
      </div>
    </div>
  );
};
