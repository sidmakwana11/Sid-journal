import React from 'react';
import { Target, ArrowRight, Edit3, Trash2, CheckCircle2 } from 'lucide-react';
import { Strategy } from '../../types';
import { formatCurrency, formatPercent, formatRMultiple } from '../../utils/formatters';

interface StrategyCardProps {
  strategy: Strategy;
  onView: (id: string) => void;
  onEdit: (strategy: Strategy) => void;
  onDelete: (id: string) => void;
}

export const StrategyCard: React.FC<StrategyCardProps> = ({
  strategy,
  onView,
  onEdit,
  onDelete
}) => {
  const isProfitable = (strategy.net_pnl || 0) >= 0;
  const compliance = strategy.avg_rule_compliance || 0;

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%', padding: '22px' }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.2) 0%, rgba(37, 99, 235, 0.05) 100%)',
              border: '1px solid rgba(59, 130, 246, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-primary)',
              boxShadow: '0 0 12px rgba(59, 130, 246, 0.2)'
            }}>
              <Target size={18} strokeWidth={2.2} />
            </div>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                {strategy.name}
              </h3>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                {strategy.rules?.length || 0} Verifiable Rules
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '4px' }}>
            <button onClick={() => onEdit(strategy)} className="btn btn-ghost" style={{ padding: '6px', color: 'var(--text-secondary)' }} title="Edit Strategy">
              <Edit3 size={14} />
            </button>
            <button onClick={() => onDelete(strategy.id)} className="btn btn-ghost" style={{ padding: '6px', color: 'var(--loss)' }} title="Delete Strategy">
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        {strategy.description && (
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {strategy.description}
          </p>
        )}

        {/* Metrics Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '8px',
          background: 'var(--bg-input)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          padding: '12px 14px',
          marginBottom: '16px'
        }}>
          <div>
            <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Trades</div>
            <div className="mono" style={{ fontSize: '14px', fontWeight: 800, marginTop: '3px' }}>{strategy.trade_count || 0}</div>
          </div>
          <div>
            <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Win Rate</div>
            <div className="mono" style={{ fontSize: '14px', fontWeight: 800, color: (strategy.win_rate || 0) >= 50 ? 'var(--profit)' : 'var(--loss)', marginTop: '3px' }}>
              {formatPercent(strategy.win_rate)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Net P&L</div>
            <div className="mono" style={{ fontSize: '14px', fontWeight: 800, color: isProfitable ? 'var(--profit)' : 'var(--loss)', marginTop: '3px' }}>
              {formatCurrency(strategy.net_pnl)}
            </div>
          </div>
        </div>

        {/* Rule Compliance Progress */}
        <div style={{ marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', marginBottom: '6px' }}>
            <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Rule Adherence:</span>
            <span className="mono" style={{ fontWeight: 800, color: compliance >= 80 ? 'var(--profit)' : 'var(--warning)' }}>
              {formatPercent(compliance)}
            </span>
          </div>
          <div style={{ height: '6px', backgroundColor: 'var(--bg-input)', borderRadius: '3px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
            <div style={{
              width: `${Math.min(100, Math.max(0, compliance))}%`,
              height: '100%',
              background: compliance >= 80 ? 'var(--profit)' : 'var(--warning)',
              borderRadius: '3px',
              transition: 'width 0.3s ease'
            }} />
          </div>
        </div>
      </div>

      <button
        onClick={() => onView(strategy.id)}
        className="btn btn-secondary"
        style={{ width: '100%', fontSize: '12px', justifyContent: 'space-between', marginTop: '12px' }}
      >
        <span>View Strategy Playbook</span>
        <ArrowRight size={14} />
      </button>
    </div>
  );
};
