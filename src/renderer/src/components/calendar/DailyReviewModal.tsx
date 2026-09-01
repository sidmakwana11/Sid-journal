import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { DailyReview } from '../../types';
import { formatCurrency, formatPercent } from '../../utils/formatters';
import { Calendar, CheckCircle2, AlertTriangle, Sparkles, TrendingUp, TrendingDown } from 'lucide-react';
import { useAccount } from '../../context/AccountContext';

interface DailyReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  date: string;
}

export const DailyReviewModal: React.FC<DailyReviewModalProps> = ({
  isOpen,
  onClose,
  date
}) => {
  const { selectedTarget } = useAccount();
  const [review, setReview] = useState<DailyReview | null>(null);
  const [whatWentWell, setWhatWentWell] = useState('');
  const [whatToImprove, setWhatToImprove] = useState('');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen || !date || !window.tradingJournal) return;

    let accId: string | undefined;
    let phaseId: string | undefined;
    if (selectedTarget.type === 'personal') accId = selectedTarget.accountId;
    if (selectedTarget.type === 'phase') phaseId = selectedTarget.phaseId;

    window.tradingJournal.calendar.getDailyReview(date, accId, phaseId).then(r => {
      setReview(r);
      setWhatWentWell(r.what_went_well || '');
      setWhatToImprove(r.what_to_improve || '');
      setNotes(r.notes || '');
    });
  }, [isOpen, date, selectedTarget]);

  const handleSave = async () => {
    if (!date || !window.tradingJournal) return;
    setIsSaving(true);
    try {
      let accId: string | undefined;
      let phaseId: string | undefined;
      if (selectedTarget.type === 'personal') accId = selectedTarget.accountId;
      if (selectedTarget.type === 'phase') phaseId = selectedTarget.phaseId;

      await window.tradingJournal.calendar.saveDailyReview(
        date,
        { what_went_well: whatWentWell, what_to_improve: whatToImprove, notes },
        accId,
        phaseId
      );
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err: any) {
      alert(`Error saving daily review: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen || !review) return null;

  const isProfitable = (review.pnl || 0) >= 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="780px"
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Calendar size={18} color="var(--accent-primary)" />
          <span>Daily Trading Review & Reflection: {date}</span>
        </div>
      }
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          <div>
            {saveSuccess && (
              <span style={{ color: 'var(--profit)', fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                <CheckCircle2 size={15} /> Notes saved!
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={onClose} className="btn btn-secondary">Close</button>
            <button onClick={handleSave} disabled={isSaving} className="btn btn-primary">
              {isSaving ? 'Saving...' : 'Save Daily Notes'}
            </button>
          </div>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Day's Stats Summary */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '10px',
          background: 'var(--bg-input)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-lg)',
          padding: '14px'
        }}>
          <div>
            <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Daily P&L</div>
            <div className="mono" style={{ fontSize: '18px', fontWeight: 800, color: isProfitable ? 'var(--profit)' : 'var(--loss)', marginTop: '2px' }}>
              {formatCurrency(review.pnl)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Trades</div>
            <div className="mono" style={{ fontSize: '18px', fontWeight: 800, marginTop: '2px' }}>
              {review.trade_count} ({review.winning_trades}W / {review.losing_trades}L)
            </div>
          </div>
          <div>
            <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Win Rate</div>
            <div className="mono" style={{ fontSize: '18px', fontWeight: 800, color: (review.win_rate || 0) >= 50 ? 'var(--profit)' : 'var(--loss)', marginTop: '2px' }}>
              {formatPercent(review.win_rate)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Rules Followed</div>
            <div className="mono" style={{ fontSize: '18px', fontWeight: 800, color: 'var(--accent-primary)', marginTop: '2px' }}>
              {review.rules_total_count ? `${review.rules_followed_count}/${review.rules_total_count}` : '-'}
            </div>
          </div>
        </div>

        {/* Strategies & Mistakes Chips */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div className="card" style={{ padding: '12px' }}>
            <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Strategies Deployed
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {(review.strategies_used || []).length > 0 ? (
                review.strategies_used!.map((s: string, i: number) => (
                  <span key={i} className="badge badge-blue">{s}</span>
                ))
              ) : (
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>None recorded</span>
              )}
            </div>
          </div>

          <div className="card" style={{ padding: '12px' }}>
            <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--loss)', marginBottom: '6px' }}>
              Mistakes Flagged
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {(review.mistakes_made || []).length > 0 ? (
                review.mistakes_made!.map((m: string, i: number) => (
                  <span key={i} className="badge badge-loss">{m}</span>
                ))
              ) : (
                <span style={{ fontSize: '12px', color: 'var(--profit)' }}>✓ Flawless execution (0 mistakes)</span>
              )}
            </div>
          </div>
        </div>

        {/* Reflection Fields */}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">What did I do well today?</label>
          <textarea
            value={whatWentWell}
            onChange={(e) => setWhatWentWell(e.target.value)}
            placeholder="e.g. Sticked to my trading plan, did not overtrade after the first winner..."
            className="textarea"
            style={{ minHeight: '70px' }}
          />
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">What should I improve next session?</label>
          <textarea
            value={whatToImprove}
            onChange={(e) => setWhatToImprove(e.target.value)}
            placeholder="e.g. Need to avoid trading 5 minutes before FOMC release..."
            className="textarea"
            style={{ minHeight: '70px' }}
          />
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Additional Daily Notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Market observations, macro sentiment notes..."
            className="textarea"
            style={{ minHeight: '60px' }}
          />
        </div>
      </div>
    </Modal>
  );
};
