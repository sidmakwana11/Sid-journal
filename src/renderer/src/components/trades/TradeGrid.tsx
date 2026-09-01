import React, { useState } from 'react';
import { TradeCard } from './TradeCard';
import { ScreenshotViewerModal } from './ScreenshotViewerModal';
import { Trade } from '../../types';
import { Layers, Image as ImageIcon, Inbox } from 'lucide-react';

interface TradeGridProps {
  trades: Trade[];
  onOpenReview: (tradeId: string) => void;
  onDeleteTrade?: (tradeId: string) => void;
}

export const TradeGrid: React.FC<TradeGridProps> = ({
  trades,
  onOpenReview,
  onDeleteTrade
}) => {
  const [viewingScreenshot, setViewingScreenshot] = useState<{
    dataUrl: string;
    tradeSymbol: string;
    tradeId: string;
  } | null>(null);

  if (trades.length === 0) {
    return (
      <div 
        style={{ 
          padding: '64px 24px', 
          textAlign: 'center', 
          background: 'var(--bg-card)', 
          border: '1px dashed var(--border-color)', 
          borderRadius: 'var(--radius-xl)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px'
        }}
      >
        <div style={{
          width: '48px',
          height: '48px',
          borderRadius: '50%',
          background: 'var(--accent-primary-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--accent-primary)',
          marginBottom: '4px'
        }}>
          <Inbox size={24} />
        </div>
        <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
          No Trade Logs Found
        </h3>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)', maxWidth: '380px' }}>
          No trade records match the current filter criteria or active trading account.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="trade-grid">
        {trades.map((trade) => (
          <TradeCard
            key={trade.id}
            trade={trade}
            onOpenReview={onOpenReview}
            onDeleteTrade={onDeleteTrade}
            onViewScreenshot={(t, dataUrl) => {
              setViewingScreenshot({
                dataUrl,
                tradeSymbol: t.symbol,
                tradeId: t.id
              });
            }}
          />
        ))}
      </div>

      {/* Enlarged Screenshot Modal when clicked from any card */}
      {viewingScreenshot && (
        <ScreenshotViewerModal
          isOpen={Boolean(viewingScreenshot)}
          onClose={() => setViewingScreenshot(null)}
          screenshotDataUrl={viewingScreenshot.dataUrl}
          tradeSymbol={viewingScreenshot.tradeSymbol}
        />
      )}
    </>
  );
};
