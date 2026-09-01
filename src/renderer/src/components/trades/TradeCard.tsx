import React, { useState, useEffect } from 'react';
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  Wallet, 
  Shield, 
  Image as ImageIcon, 
  Maximize2, 
  Edit3, 
  Trash2, 
  Sparkles, 
  CheckCircle2, 
  Clock,
  BarChart2
} from 'lucide-react';
import { Trade } from '../../types';
import { formatCurrency, formatDateTime, formatRMultiple } from '../../utils/formatters';

interface TradeCardProps {
  trade: Trade;
  onOpenReview: (tradeId: string) => void;
  onDeleteTrade?: (tradeId: string) => void;
  onViewScreenshot?: (trade: Trade, dataUrl: string) => void;
}

// Global in-memory cache for screenshot data URLs to prevent redundant IPC fetches
const screenshotCache = new Map<string, string>();

export const TradeCard: React.FC<TradeCardProps> = ({
  trade,
  onOpenReview,
  onDeleteTrade,
  onViewScreenshot
}) => {
  const isWin = trade.net_pnl > 0;
  const isLoss = trade.net_pnl < 0;
  const pnlColor = isWin ? 'var(--profit)' : isLoss ? 'var(--loss)' : 'var(--text-secondary)';
  const hasScreenshot = Boolean(trade.screenshot);
  const isReviewed = trade.review_status === 'reviewed';

  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(() => {
    return screenshotCache.get(trade.id) || null;
  });
  const [isLoadingScreenshot, setIsLoadingScreenshot] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    if (hasScreenshot) {
      if (screenshotCache.has(trade.id)) {
        setScreenshotUrl(screenshotCache.get(trade.id)!);
        return;
      }

      if (window.tradingJournal?.screenshots?.get) {
        setIsLoadingScreenshot(true);
        window.tradingJournal.screenshots.get(trade.id)
          .then((res) => {
            if (isMounted && res?.dataUrl) {
              screenshotCache.set(trade.id, res.dataUrl);
              setScreenshotUrl(res.dataUrl);
            }
          })
          .catch((err) => {
            console.error('Failed to load trade screenshot:', err);
          })
          .finally(() => {
            if (isMounted) setIsLoadingScreenshot(false);
          });
      }
    } else {
      setScreenshotUrl(null);
    }

    return () => {
      isMounted = false;
    };
  }, [trade.id, hasScreenshot]);

  const handleImageClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (screenshotUrl && onViewScreenshot) {
      onViewScreenshot(trade, screenshotUrl);
    } else {
      onOpenReview(trade.id);
    }
  };

  const effectiveVolume = trade.manual_volume ?? trade.volume;
  const effectiveEntry = trade.manual_entry_price ?? trade.entry_price;
  const effectiveExit = trade.manual_exit_price ?? trade.exit_price;

  return (
    <div 
      className={`trade-card ${isWin ? 'trade-card-win' : isLoss ? 'trade-card-loss' : ''}`}
      onClick={() => onOpenReview(trade.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onOpenReview(trade.id);
        }
      }}
    >
      {/* 1. Header: Date/Time & Account Badge */}
      <div className="trade-card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Clock size={12} color="var(--text-muted)" />
          <span className="mono" style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 600 }}>
            {formatDateTime(trade.close_time)}
          </span>
        </div>

        {/* Account / Phase Pill */}
        {trade.account_name ? (
          <span 
            className="badge badge-neutral" 
            style={{ fontSize: '10px', padding: '2px 7px', maxWidth: '125px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} 
            title={trade.account_name}
          >
            <Wallet size={10} color="var(--accent-primary)" />
            <span>{trade.account_name}</span>
          </span>
        ) : trade.funded_phase_name ? (
          <span 
            className="badge badge-amber" 
            style={{ fontSize: '10px', padding: '2px 7px', maxWidth: '125px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} 
            title={trade.funded_phase_name}
          >
            <Shield size={10} />
            <span>{trade.funded_phase_name}</span>
          </span>
        ) : (
          <span className="badge badge-neutral" style={{ fontSize: '10px', padding: '2px 7px' }}>
            Account
          </span>
        )}
      </div>

      {/* 2. Image Preview Container */}
      <div 
        className="trade-card-image-wrap" 
        onClick={handleImageClick}
        title={screenshotUrl ? "Click to view enlarged screenshot" : "Click to review trade and attach chart"}
      >
        {screenshotUrl ? (
          <>
            <img 
              src={screenshotUrl} 
              alt={`${trade.symbol} Chart Screenshot`} 
              loading="lazy"
            />
            <div className="trade-card-image-overlay">
              <Maximize2 size={15} />
              <span>Expand Chart</span>
            </div>
            <div className="trade-card-ss-badge">
              <ImageIcon size={11} />
              <span>{trade.screenshot_count && trade.screenshot_count > 1 ? `${trade.screenshot_count} Frames` : 'Chart'}</span>
            </div>
          </>
        ) : isLoadingScreenshot ? (
          <div className="trade-card-placeholder">
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Loading chart...</span>
          </div>
        ) : (
          <div className="trade-card-placeholder">
            <BarChart2 size={26} strokeWidth={1.5} style={{ opacity: 0.5 }} />
            <span style={{ fontSize: '11px', fontWeight: 600, opacity: 0.8 }}>No Chart Attached</span>
          </div>
        )}
      </div>

      {/* 3. Card Body */}
      <div className="trade-card-body">
        {/* Symbol, Side Badge, Volume */}
        <div className="trade-card-row-identity">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="trade-card-symbol">{trade.symbol}</span>
            <span className={`badge ${trade.direction === 'BUY' ? 'badge-profit' : 'badge-loss'}`} style={{ fontSize: '10px', padding: '2px 7px' }}>
              {trade.direction === 'BUY' ? <ArrowUpRight size={11} strokeWidth={2.5} /> : <ArrowDownRight size={11} strokeWidth={2.5} />}
              {trade.direction}
            </span>
          </div>

          <span className="mono" style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', background: 'var(--bg-input)', padding: '2px 7px', borderRadius: 'var(--radius-xs)', border: '1px solid var(--border-subtle)' }}>
            {effectiveVolume} {Number(effectiveVolume) === 1 ? 'lot' : 'lots'}
          </span>
        </div>

        {/* P&L and R-Multiple */}
        <div className="trade-card-row-pnl">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
            <span style={{ fontSize: '9.5px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em' }}>
              Net Realized P&L
            </span>
            <span className="trade-card-pnl-val" style={{ color: pnlColor }}>
              {formatCurrency(trade.net_pnl)}
            </span>
          </div>

          {trade.r_multiple !== null && trade.r_multiple !== undefined ? (
            <span 
              className="mono" 
              style={{
                color: trade.r_multiple >= 0 ? 'var(--profit)' : 'var(--loss)',
                background: trade.r_multiple >= 0 ? 'var(--profit-subtle)' : 'var(--loss-subtle)',
                border: `1px solid ${trade.r_multiple >= 0 ? 'var(--profit-border)' : 'var(--loss-border)'}`,
                padding: '3px 8px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '11px',
                fontWeight: 800
              }}
            >
              {formatRMultiple(trade.r_multiple)}
            </span>
          ) : (
            <span className={`badge ${isReviewed ? 'badge-blue' : 'badge-amber'}`} style={{ fontSize: '10px' }}>
              {isReviewed ? <CheckCircle2 size={10} /> : <Clock size={10} />}
              {isReviewed ? 'Reviewed' : 'Unreviewed'}
            </span>
          )}
        </div>

        {/* Meta: Entry / Exit / Strategy */}
        <div className="trade-card-meta">
          <div className="trade-card-meta-item">
            <span className="trade-card-meta-label">Entry Price</span>
            <span className="trade-card-meta-val">{effectiveEntry || '-'}</span>
          </div>
          <div className="trade-card-meta-item">
            <span className="trade-card-meta-label">Exit Price</span>
            <span className="trade-card-meta-val">{effectiveExit || '-'}</span>
          </div>
        </div>

        {/* Strategy / Rules Adherence Tag */}
        {trade.strategy_name && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', background: 'var(--bg-input)', padding: '4px 8px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
            <span style={{ color: 'var(--text-primary)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '140px' }} title={trade.strategy_name}>
              {trade.strategy_name}
            </span>
            {trade.rules_total_count && trade.rules_total_count > 0 ? (
              <span className="mono" style={{ fontSize: '10px', fontWeight: 700, color: trade.rules_followed_count === trade.rules_total_count ? 'var(--profit)' : 'var(--warning)' }}>
                {trade.rules_followed_count}/{trade.rules_total_count} ({trade.rules_compliance_percent?.toFixed(0)}%)
              </span>
            ) : null}
          </div>
        )}
      </div>

      {/* 4. Footer Actions */}
      <div className="trade-card-footer" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span className={`badge ${isReviewed ? 'badge-blue' : 'badge-amber'}`} style={{ fontSize: '10px' }}>
            {isReviewed ? <CheckCircle2 size={10} /> : <Clock size={10} />}
            {isReviewed ? 'Reviewed' : 'Pending'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            onClick={() => onOpenReview(trade.id)}
            className={`btn ${isReviewed ? 'btn-secondary' : 'btn-primary'}`}
            style={{ fontSize: '11px', padding: '4px 10px', gap: '4px' }}
            title={isReviewed ? 'Edit Journal Entry' : 'Complete Journal Review'}
          >
            {isReviewed ? <Edit3 size={12} /> : <Sparkles size={12} />}
            <span>{isReviewed ? 'Edit' : 'Review'}</span>
          </button>

          {onDeleteTrade && (
            <button
              onClick={() => onDeleteTrade(trade.id)}
              className="btn btn-ghost"
              style={{ fontSize: '11px', padding: '4px 7px', color: 'var(--text-muted)' }}
              title="Delete Trade Log"
            >
              <Trash2 size={12} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
