import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { 
  Download, 
  Trash2, 
  RefreshCw, 
  Columns, 
  Maximize2, 
  ChevronLeft, 
  ChevronRight,
  Layers,
  Sparkles,
  Info
} from 'lucide-react';
import { TradeScreenshot } from '../../types';

export interface ScreenshotItem {
  id?: string;
  timeframe_tag: string;
  dataUrl: string;
  filename: string;
  caption?: string;
}

interface ScreenshotViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  screenshots: ScreenshotItem[];
  initialTag?: string;
  tradeSymbol?: string;
  onReplace?: (tag: string) => void;
  onDelete?: (screenshotId?: string, tag?: string) => void;
}

const TIMEFRAME_LABELS: Record<string, { label: string; icon: string; desc: string }> = {
  htf: { label: 'HTF Context', icon: '🌐', desc: '4H / Daily Higher Timeframe Trend & Key Levels' },
  entry: { label: 'Entry Trigger', icon: '🎯', desc: '5m / 15m Execution & Entry Confirmation' },
  outcome: { label: 'Trade Outcome', icon: '🏁', desc: 'Post-Trade Management & Final Exit' },
  custom: { label: 'Additional Chart', icon: '📸', desc: 'Extra Analysis / Indicators' }
};

export const ScreenshotViewerModal: React.FC<ScreenshotViewerModalProps> = ({
  isOpen,
  onClose,
  screenshots,
  initialTag = 'entry',
  tradeSymbol = 'Trade',
  onReplace,
  onDelete
}) => {
  const [activeTag, setActiveTag] = useState<string>(initialTag);
  const [isSplitView, setIsSplitView] = useState<boolean>(false);
  const [splitSecondaryTag, setSplitSecondaryTag] = useState<string>('htf');

  // Sync active tag when opening
  useEffect(() => {
    if (isOpen) {
      if (initialTag && screenshots.some(s => s.timeframe_tag === initialTag)) {
        setActiveTag(initialTag);
      } else if (screenshots.length > 0) {
        setActiveTag(screenshots[0].timeframe_tag);
      }
    }
  }, [isOpen, initialTag, screenshots]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        const idx = screenshots.findIndex(s => s.timeframe_tag === activeTag);
        if (idx !== -1 && idx < screenshots.length - 1) {
          setActiveTag(screenshots[idx + 1].timeframe_tag);
        }
      } else if (e.key === 'ArrowLeft') {
        const idx = screenshots.findIndex(s => s.timeframe_tag === activeTag);
        if (idx > 0) {
          setActiveTag(screenshots[idx - 1].timeframe_tag);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, activeTag, screenshots]);

  if (!isOpen || screenshots.length === 0) return null;

  const currentScreenshot = screenshots.find(s => s.timeframe_tag === activeTag) || screenshots[0];
  const secondaryScreenshot = screenshots.find(s => s.timeframe_tag === splitSecondaryTag) || screenshots.find(s => s.timeframe_tag !== activeTag) || screenshots[0];

  const currentConfig = TIMEFRAME_LABELS[currentScreenshot?.timeframe_tag] || {
    label: currentScreenshot?.timeframe_tag?.toUpperCase() || 'Chart',
    icon: '📸',
    desc: 'Chart Screenshot'
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span>📸 {tradeSymbol} Multi-Frame Analysis</span>
          <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>
            ({screenshots.length} {screenshots.length === 1 ? 'frame' : 'frames'})
          </span>
        </div>
      }
      maxWidth={isSplitView ? '1200px' : '980px'}
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
          <div>
            {onDelete && currentScreenshot && (
              <button
                onClick={() => onDelete(currentScreenshot.id, currentScreenshot.timeframe_tag)}
                className="btn btn-danger"
                style={{ fontSize: '12px' }}
              >
                <Trash2 size={14} />
                <span>Delete This Frame</span>
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {screenshots.length > 1 && (
              <button
                onClick={() => setIsSplitView(!isSplitView)}
                className={`btn ${isSplitView ? 'btn-primary' : 'btn-secondary'}`}
                style={{ fontSize: '12px' }}
                title="Toggle Side-by-Side Comparison View"
              >
                <Columns size={14} />
                <span>{isSplitView ? 'Single View' : 'Split Comparison'}</span>
              </button>
            )}

            {onReplace && currentScreenshot && (
              <button
                onClick={() => onReplace(currentScreenshot.timeframe_tag)}
                className="btn btn-secondary"
                style={{ fontSize: '12px' }}
              >
                <RefreshCw size={14} />
                <span>Replace Image</span>
              </button>
            )}

            <button onClick={onClose} className="btn btn-primary" style={{ fontSize: '12px' }}>
              Close
            </button>
          </div>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* Timeframe Stage Tabs */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', gap: '6px', background: 'var(--bg-input)', padding: '4px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
            {screenshots.map((s) => {
              const cfg = TIMEFRAME_LABELS[s.timeframe_tag] || { label: s.timeframe_tag.toUpperCase(), icon: '📸' };
              const isActive = s.timeframe_tag === activeTag;
              return (
                <button
                  key={s.timeframe_tag + (s.id || '')}
                  type="button"
                  onClick={() => setActiveTag(s.timeframe_tag)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '12px',
                    fontWeight: isActive ? 800 : 500,
                    background: isActive ? 'var(--accent-primary)' : 'transparent',
                    color: isActive ? '#ffffff' : 'var(--text-secondary)',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span>{cfg.icon}</span>
                  <span>{cfg.label}</span>
                </button>
              );
            })}
          </div>

          {/* Frame Description / Subtitle */}
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Info size={13} color="var(--accent-primary)" />
            <span>{currentConfig.desc}</span>
          </div>
        </div>

        {/* Image Display Area: Single or Split View */}
        {!isSplitView ? (
          <div style={{ position: 'relative' }}>
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              background: '#05070d',
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden',
              maxHeight: '68vh',
              minHeight: '380px',
              border: '1px solid var(--border-color)',
              position: 'relative'
            }}>
              <img
                src={currentScreenshot.dataUrl}
                alt={currentScreenshot.filename}
                style={{ maxWidth: '100%', maxHeight: '68vh', objectFit: 'contain' }}
              />

              {/* Caption Overlay if present */}
              {currentScreenshot.caption && (
                <div style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  background: 'linear-gradient(180deg, transparent 0%, rgba(5, 7, 13, 0.9) 100%)',
                  padding: '24px 20px 14px 20px',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 500
                }}>
                  {currentScreenshot.caption}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Split View Comparison */
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            {/* Left Frame */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--accent-primary)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>{currentConfig.icon}</span>
                <span>{currentConfig.label}</span>
              </div>
              <div style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                background: '#05070d',
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
                height: '420px',
                border: '1px solid var(--border-color)'
              }}>
                <img
                  src={currentScreenshot.dataUrl}
                  alt="Left Frame"
                  style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                />
              </div>
            </div>

            {/* Right Frame */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: '#a855f7', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>{(TIMEFRAME_LABELS[secondaryScreenshot?.timeframe_tag] || { icon: '📸' }).icon}</span>
                  <span>{(TIMEFRAME_LABELS[secondaryScreenshot?.timeframe_tag] || { label: secondaryScreenshot?.timeframe_tag }).label}</span>
                </div>
                {screenshots.length > 2 && (
                  <select
                    value={splitSecondaryTag}
                    onChange={(e) => setSplitSecondaryTag(e.target.value)}
                    className="select"
                    style={{ fontSize: '11px', padding: '2px 8px', height: '24px' }}
                  >
                    {screenshots.filter(s => s.timeframe_tag !== activeTag).map(s => (
                      <option key={s.timeframe_tag} value={s.timeframe_tag}>
                        Compare with: {(TIMEFRAME_LABELS[s.timeframe_tag] || { label: s.timeframe_tag }).label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                background: '#05070d',
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
                height: '420px',
                border: '1px solid var(--border-color)'
              }}>
                <img
                  src={secondaryScreenshot.dataUrl}
                  alt="Right Frame"
                  style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
