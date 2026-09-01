import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { FundedPhase, MT5Connection, PropAccountStatus } from '../../types';
import { PROP_STATUS_OPTIONS, normalizePropStatus } from '../../utils/propStatus';
import { Layers } from 'lucide-react';

interface FundedPhaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  fundedAccountId: string;
  phase: FundedPhase | null;
  onSaved: () => void;
}

export const FundedPhaseModal: React.FC<FundedPhaseModalProps> = ({
  isOpen,
  onClose,
  fundedAccountId,
  phase,
  onSaved
}) => {
  const [name, setName] = useState('Phase 1 - Challenge');
  const [phaseType, setPhaseType] = useState<'challenge' | 'verification' | 'funded' | 'custom'>('challenge');
  const [status, setStatus] = useState<PropAccountStatus>('evaluation');
  const [startingBalance, setStartingBalance] = useState('100000');
  const [accountSize, setAccountSize] = useState('100000');
  const [profitTargetAmount, setProfitTargetAmount] = useState('10000');
  const [maxDailyLossAmount, setMaxDailyLossAmount] = useState('5000');
  const [maxOverallLossAmount, setMaxOverallLossAmount] = useState('10000');
  const [minTradingDays, setMinTradingDays] = useState('4');
  const [timeLimitDays, setTimeLimitDays] = useState('60');
  const [mt5ConnectionId, setMt5ConnectionId] = useState('');
  const [notes, setNotes] = useState('');
  const [connections, setConnections] = useState<MT5Connection[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && window.tradingJournal) {
      window.tradingJournal.mt5.getConnections().then(setConnections);
    }

    if (phase) {
      setName(phase.name);
      setPhaseType(phase.phase_type);
      setStatus(normalizePropStatus(phase.status));
      setStartingBalance(String(phase.starting_balance));
      setAccountSize(String(phase.account_size));
      setProfitTargetAmount(phase.profit_target_amount ? String(phase.profit_target_amount) : '');
      setMaxDailyLossAmount(phase.max_daily_loss_amount ? String(phase.max_daily_loss_amount) : '');
      setMaxOverallLossAmount(phase.max_overall_loss_amount ? String(phase.max_overall_loss_amount) : '');
      setMinTradingDays(String(phase.min_trading_days || 0));
      setTimeLimitDays(phase.time_limit_days ? String(phase.time_limit_days) : '');
      setMt5ConnectionId(phase.mt5_connection_id || '');
      setNotes(phase.notes || '');
    } else {
      setName('Phase 1 - Challenge');
      setPhaseType('challenge');
      setStatus('evaluation');
      setStartingBalance('100000');
      setAccountSize('100000');
      setProfitTargetAmount('10000');
      setMaxDailyLossAmount('5000');
      setMaxOverallLossAmount('10000');
      setMinTradingDays('4');
      setTimeLimitDays('60');
      setMt5ConnectionId('');
      setNotes('');
    }
  }, [phase, isOpen]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    console.log('[FundedPhaseModal] handleSubmit triggered', { name, phaseType, status, startingBalance, fundedAccountId });

    if (!window.tradingJournal) {
      console.error('[FundedPhaseModal] window.tradingJournal is not available!');
      alert('Error: tradingJournal Electron API is not available.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: Partial<FundedPhase> = {
        funded_account_id: fundedAccountId,
        name: name.trim() || 'Phase 1 - Challenge',
        phase_type: phaseType,
        status: status,
        starting_balance: parseFloat(startingBalance) || 100000,
        account_size: parseFloat(accountSize) || 100000,
        profit_target_amount: profitTargetAmount ? parseFloat(profitTargetAmount) : undefined,
        max_daily_loss_amount: maxDailyLossAmount ? parseFloat(maxDailyLossAmount) : undefined,
        max_overall_loss_amount: maxOverallLossAmount ? parseFloat(maxOverallLossAmount) : undefined,
        min_trading_days: parseInt(minTradingDays, 10) || 0,
        time_limit_days: timeLimitDays ? parseInt(timeLimitDays, 10) : undefined,
        mt5_connection_id: mt5ConnectionId || undefined,
        notes: notes.trim()
      };

      if (phase) {
        console.log('[FundedPhaseModal] Updating phase ID:', phase.id);
        const res = await window.tradingJournal.funded.updatePhase(phase.id, payload);
        console.log('[FundedPhaseModal] Phase updated:', res);
      } else {
        console.log('[FundedPhaseModal] Creating phase with payload:', payload);
        const res = await window.tradingJournal.funded.createPhase(payload);
        console.log('[FundedPhaseModal] Phase created successfully:', res);
      }
      onSaved();
      onClose();
    } catch (err: any) {
      console.error('[FundedPhaseModal] Error saving phase:', err);
      alert(`Error saving phase: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Layers size={18} color="var(--warning)" />
          <span>{phase ? 'Edit Funded Account Phase' : 'Add Funded Account Phase'}</span>
        </div>
      }
      footer={
        <>
          <button onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button type="button" onClick={handleSubmit} disabled={isSubmitting} className="btn btn-primary">
            {isSubmitting ? 'Saving...' : phase ? 'Save Changes' : 'Create Phase'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '12px' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Phase Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Phase 1 - Challenge"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Phase Type</label>
            <select value={phaseType} onChange={(e) => setPhaseType(e.target.value as any)} className="select">
              <option value="challenge">Challenge / Eval</option>
              <option value="verification">Verification</option>
              <option value="funded">Funded Live</option>
              <option value="custom">Custom</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Phase Status</label>
            <select 
              value={normalizePropStatus(status)} 
              onChange={(e) => setStatus(e.target.value as any)} 
              className="select"
              style={{ fontWeight: 700 }}
            >
              {PROP_STATUS_OPTIONS.map(opt => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Starting Balance ($)</label>
            <input
              type="number"
              value={startingBalance}
              onChange={(e) => setStartingBalance(e.target.value)}
              className="input mono"
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">MT5 Dedicated Connection</label>
            <select value={mt5ConnectionId} onChange={(e) => setMt5ConnectionId(e.target.value)} className="select">
              <option value="">-- No Auto Bridge --</option>
              {connections.map(c => (
                <option key={c.id} value={c.id}>{c.name} {c.server ? `(${c.server})` : ''} - [{c.status}]</option>
              ))}
            </select>
          </div>
        </div>

        {/* Risk & Target Rules */}
        <div style={{ padding: '14px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Phase Target & Risk Limits (Journal-calculated)
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '10px' }}>Profit Target ($)</label>
              <input
                type="number"
                value={profitTargetAmount}
                onChange={(e) => setProfitTargetAmount(e.target.value)}
                className="input mono"
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '10px' }}>Max Daily Loss ($)</label>
              <input
                type="number"
                value={maxDailyLossAmount}
                onChange={(e) => setMaxDailyLossAmount(e.target.value)}
                className="input mono"
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '10px' }}>Max Overall Loss ($)</label>
              <input
                type="number"
                value={maxOverallLossAmount}
                onChange={(e) => setMaxOverallLossAmount(e.target.value)}
                className="input mono"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '10px' }}>Min Trading Days</label>
              <input
                type="number"
                value={minTradingDays}
                onChange={(e) => setMinTradingDays(e.target.value)}
                className="input mono"
              />
            </div>
            <div className="form-group" style={{ fontSize: '10px', marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '10px' }}>Time Limit (Days)</label>
              <input
                type="number"
                value={timeLimitDays}
                onChange={(e) => setTimeLimitDays(e.target.value)}
                className="input mono"
              />
            </div>
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Notes</label>
          <textarea
            placeholder="Special rule notes (e.g. consistency rule, weekend holding policy)..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="textarea"
            style={{ minHeight: '60px' }}
          />
        </div>
      </form>
    </Modal>
  );
};
