import React from 'react';
import { 
  Image as ImageIcon, 
  Trash2, 
  Edit3, 
  CheckCircle2, 
  Clock, 
  ArrowUpRight, 
  ArrowDownRight,
  Sparkles,
  Wallet,
  Shield
} from 'lucide-react';
import { Trade } from '../../types';
import { formatCurrency, formatDateTime, formatRMultiple } from '../../utils/formatters';

interface TradeTableProps {
  trades: Trade[];
  onOpenReview: (tradeId: string) => void;
  onDeleteTrade?: (tradeId: string) => void;
}

export const TradeTable: React.FC<TradeTableProps> = ({
  trades,
  onOpenReview,
  onDeleteTrade
}) => {
  if (trades.length === 0) {
    return (
      <div style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
        No trades found matching the current filters.
      </div>
    );
  }

  return (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            <th>Date & Time</th>
            <th>Account / Phase</th>
            <th>Symbol</th>
            <th>Side</th>
            <th>Volume</th>
            <th>Entry</th>
            <th>Exit</th>
            <th>Net P&L</th>
            <th>R Multiple</th>
            <th>Strategy</th>
            <th>Rules Adherence</th>
            <th style={{ textAlign: 'center' }}>Chart</th>
            <th>Status</th>
            <th style={{ textAlign: 'right' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {trades.map(t => {
            const isWin = t.net_pnl > 0;
            const isLoss = t.net_pnl < 0;
            const pnlColor = isWin ? 'var(--profit)' : isLoss ? 'var(--loss)' : 'var(--text-secondary)';
            const hasScreenshot = Boolean(t.screenshot);
            const isReviewed = t.review_status === 'reviewed';

            return (
              <tr 
                key={t.id} 
                onClick={() => onOpenReview(t.id)}
                style={{ cursor: 'pointer' }}
              >
                <td className="mono" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {formatDateTime(t.close_time)}
                </td>

                {/* Associated Account / Phase */}
                <td>
                  {t.account_name ? (
                    <span className="badge badge-neutral" style={{ fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={t.account_name}>
                      <Wallet size={11} color="var(--accent-primary)" />
                      <span>{t.account_name}</span>
                    </span>
                  ) : t.funded_phase_name ? (
                    <span className="badge badge-amber" style={{ fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={t.funded_phase_name}>
                      <Shield size={11} />
                      <span>{t.funded_phase_name}</span>
                    </span>
                  ) : (
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>-</span>
                  )}
                </td>

                <td>
                  <span style={{ fontWeight: 800, fontSize: '13px', letterSpacing: '0.02em', color: 'var(--text-primary)' }}>
                    {t.symbol}
                  </span>
                </td>

                <td>
                  <span className={`badge ${t.direction === 'BUY' ? 'badge-profit' : 'badge-loss'}`} style={{ fontSize: '10px' }}>
                    {t.direction === 'BUY' ? <ArrowUpRight size={12} strokeWidth={2.5} /> : <ArrowDownRight size={12} strokeWidth={2.5} />}
                    {t.direction}
                  </span>
                </td>

                <td className="mono" style={{ fontSize: '12px' }}>
                  {t.manual_volume ?? t.volume} lots
                </td>

                <td className="mono" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {t.manual_entry_price ?? t.entry_price}
                </td>

                <td className="mono" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {t.manual_exit_price ?? t.exit_price}
                </td>

                <td className="mono" style={{ fontWeight: 800, fontSize: '14px', color: pnlColor }}>
                  {formatCurrency(t.net_pnl)}
                </td>

                <td className="mono" style={{ fontWeight: 700 }}>
                  {t.r_multiple !== null && t.r_multiple !== undefined ? (
                    <span style={{
                      color: t.r_multiple >= 0 ? 'var(--profit)' : 'var(--loss)',
                      background: t.r_multiple >= 0 ? 'var(--profit-subtle)' : 'var(--loss-subtle)',
                      padding: '2px 7px',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '11px'
                    }}>
                      {formatRMultiple(t.r_multiple)}
                    </span>
                  ) : (
                    <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>-</span>
                  )}
                </td>

                <td style={{ fontSize: '12px', color: t.strategy_name ? 'var(--text-primary)' : 'var(--text-muted)', fontWeight: t.strategy_name ? 600 : 400 }}>
                  {t.strategy_name || 'Unassigned'}
                </td>

                <td>
                  {t.rules_total_count && t.rules_total_count > 0 ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span className="mono" style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        color: t.rules_followed_count === t.rules_total_count ? 'var(--profit)' : 'var(--warning)',
                      }}>
                        {t.rules_followed_count}/{t.rules_total_count}
                      </span>
                      <span style={{
                        fontSize: '10px',
                        color: 'var(--text-muted)',
                        background: 'var(--bg-input)',
                        padding: '1px 5px',
                        borderRadius: '4px'
                      }}>
                        {t.rules_compliance_percent?.toFixed(0)}%
                      </span>
                    </div>
                  ) : (
                    <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>-</span>
                  )}
                </td>

                <td style={{ textAlign: 'center' }}>
                  {hasScreenshot ? (
                    <span title="Screenshot attached" style={{
                      color: 'var(--accent-primary)',
                      background: 'var(--accent-primary-subtle)',
                      padding: '4px 8px',
                      borderRadius: 'var(--radius-sm)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      border: '1px solid var(--border-hover)'
                    }}>
                      <ImageIcon size={14} />
                    </span>
                  ) : (
                    <span style={{ color: 'var(--border-color)', display: 'inline-flex' }}>
                      <ImageIcon size={14} />
                    </span>
                  )}
                </td>

                <td>
                  <span className={`badge ${isReviewed ? 'badge-blue' : 'badge-amber'}`} style={{ fontSize: '10px' }}>
                    {isReviewed ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                    {isReviewed ? 'Reviewed' : 'Unreviewed'}
                  </span>
                </td>

                <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                  <div style={{ display: 'inline-flex', gap: '6px' }}>
                    <button
                      onClick={() => onOpenReview(t.id)}
                      className={`btn ${isReviewed ? 'btn-ghost' : 'btn-primary'}`}
                      style={{ fontSize: '11px', padding: '5px 10px' }}
                      title={isReviewed ? 'Edit Journal Review' : 'Complete Journal Review'}
                    >
                      {isReviewed ? <Edit3 size={13} /> : <Sparkles size={13} />}
                      <span>{isReviewed ? 'Edit' : 'Review'}</span>
                    </button>
                    {onDeleteTrade && (
                      <button
                        onClick={() => onDeleteTrade(t.id)}
                        className="btn btn-ghost"
                        style={{ fontSize: '11px', padding: '5px 8px', color: 'var(--text-muted)' }}
                        title="Delete trade"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
