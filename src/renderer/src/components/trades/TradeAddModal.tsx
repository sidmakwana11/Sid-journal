import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Plus } from 'lucide-react';
import { useAccount } from '../../context/AccountContext';
import { Strategy, FundedPhase } from '../../types';
import { isPropFailed } from '../../utils/propStatus';

interface TradeAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export const TradeAddModal: React.FC<TradeAddModalProps> = ({
  isOpen,
  onClose,
  onSaved
}) => {
  const { personalAccounts, fundedAccounts, selectedTarget } = useAccount();

  const [targetId, setTargetId] = useState('');
  const [targetType, setTargetType] = useState<'personal' | 'phase'>('personal');
  const [symbol, setSymbol] = useState('XAUUSD');
  const [direction, setDirection] = useState<'BUY' | 'SELL'>('BUY');
  const [volume, setVolume] = useState('0.5');
  const [entryPrice, setEntryPrice] = useState('');
  const [exitPrice, setExitPrice] = useState('');
  const [netPnl, setNetPnl] = useState('');
  const [initialRisk, setInitialRisk] = useState('');
  const [stopLoss, setStopLoss] = useState('');
  const [takeProfit, setTakeProfit] = useState('');
  const [strategyId, setStrategyId] = useState('');
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && window.tradingJournal) {
      window.tradingJournal.strategies.getAll().then(setStrategies);

      if (selectedTarget.type === 'personal') {
        setTargetType('personal');
        setTargetId(selectedTarget.accountId);
      } else if (selectedTarget.type === 'phase') {
        setTargetType('phase');
        setTargetId(selectedTarget.phaseId);
      } else if (personalAccounts.length > 0) {
        setTargetType('personal');
        setTargetId(personalAccounts[0].id);
      }
    }
  }, [isOpen, selectedTarget, personalAccounts]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!symbol.trim() || !entryPrice || !exitPrice || !netPnl || !window.tradingJournal) return;

    setIsSubmitting(true);
    try {
      const now = new Date().toISOString();
      const pnlNum = parseFloat(netPnl) || 0;
      const riskNum = initialRisk ? parseFloat(initialRisk) : undefined;
      const rMultiple = riskNum && riskNum > 0 ? Number((pnlNum / riskNum).toFixed(2)) : undefined;

      await window.tradingJournal.trades.create({
        account_id: targetType === 'personal' ? targetId : undefined,
        funded_phase_id: targetType === 'phase' ? targetId : undefined,
        symbol: symbol.trim().toUpperCase(),
        direction,
        volume: parseFloat(volume) || 0.1,
        entry_price: parseFloat(entryPrice),
        exit_price: parseFloat(exitPrice),
        stop_loss: stopLoss ? parseFloat(stopLoss) : undefined,
        take_profit: takeProfit ? parseFloat(takeProfit) : undefined,
        gross_profit: pnlNum,
        net_pnl: pnlNum,
        initial_risk_amount: riskNum,
        r_multiple: rMultiple,
        strategy_id: strategyId || undefined,
        open_time: now,
        close_time: now,
        review_status: 'unreviewed'
      });

      onSaved();
      onClose();
    } catch (err: any) {
      alert(`Error creating trade: ${err.message}`);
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
          <Plus size={18} color="var(--accent-primary)" />
          <span>Add Trade Record</span>
        </div>
      }
      footer={
        <>
          <button onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={isSubmitting || !symbol || !netPnl} className="btn btn-primary">
            {isSubmitting ? 'Adding...' : 'Add Trade'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* Account / Phase Selector */}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Assign To Account / Phase *</label>
          <select
            value={`${targetType}:${targetId}`}
            onChange={(e) => {
              const [type, id] = e.target.value.split(':');
              setTargetType(type as any);
              setTargetId(id);
            }}
            className="select"
            style={{ fontWeight: 600 }}
          >
            <optgroup label="Personal Accounts">
              {personalAccounts.map(a => (
                <option key={a.id} value={`personal:${a.id}`}>{a.name} ({a.currency})</option>
              ))}
            </optgroup>
            <optgroup label="Funded Account Phases">
              {fundedAccounts.flatMap(fa => (fa.phases || []).map((p: FundedPhase) => {
                const isFail = isPropFailed(p.status, p.is_rule_breached) || isPropFailed(fa.status);
                return (
                  <option key={p.id} value={`phase:${p.id}`}>
                    {fa.prop_firm_name} → {p.name} {isFail ? '[FAILED]' : ''}
                  </option>
                );
              }))}
            </optgroup>
          </select>
        </div>

        {/* Symbol & Direction */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr', gap: '12px' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Symbol *</label>
            <input
              type="text"
              required
              placeholder="e.g. XAUUSD, EURUSD"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              className="input mono"
              style={{ fontWeight: 700 }}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Direction</label>
            <select value={direction} onChange={(e) => setDirection(e.target.value as any)} className="select">
              <option value="BUY">BUY (Long)</option>
              <option value="SELL">SELL (Short)</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Volume (Lots)</label>
            <input
              type="number"
              step="0.01"
              value={volume}
              onChange={(e) => setVolume(e.target.value)}
              className="input mono"
            />
          </div>
        </div>

        {/* Entry, Exit, Net PnL */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Entry Price *</label>
            <input
              type="number"
              step="any"
              required
              placeholder="e.g. 2350.50"
              value={entryPrice}
              onChange={(e) => setEntryPrice(e.target.value)}
              className="input mono"
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Exit Price *</label>
            <input
              type="number"
              step="any"
              required
              placeholder="e.g. 2362.80"
              value={exitPrice}
              onChange={(e) => setExitPrice(e.target.value)}
              className="input mono"
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Net P&L ($) *</label>
            <input
              type="number"
              step="any"
              required
              placeholder="e.g. +350.00 or -120.00"
              value={netPnl}
              onChange={(e) => setNetPnl(e.target.value)}
              className="input mono"
              style={{ fontWeight: 700 }}
            />
          </div>
        </div>

        {/* Stop Loss, Take Profit, Risk */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Stop Loss</label>
            <input
              type="number"
              step="any"
              placeholder="e.g. 2345.00"
              value={stopLoss}
              onChange={(e) => setStopLoss(e.target.value)}
              className="input mono"
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Take Profit</label>
            <input
              type="number"
              step="any"
              placeholder="e.g. 2370.00"
              value={takeProfit}
              onChange={(e) => setTakeProfit(e.target.value)}
              className="input mono"
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Initial Risk ($)</label>
            <input
              type="number"
              step="any"
              placeholder="e.g. 150"
              value={initialRisk}
              onChange={(e) => setInitialRisk(e.target.value)}
              className="input mono"
            />
          </div>
        </div>

        {/* Strategy */}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Strategy (Optional)</label>
          <select value={strategyId} onChange={(e) => setStrategyId(e.target.value)} className="select">
            <option value="">-- Associate Later in Review --</option>
            {strategies.map(s => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
      </form>
    </Modal>
  );
};
