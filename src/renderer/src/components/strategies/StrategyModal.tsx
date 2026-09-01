import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Target } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Strategy, StrategyRule } from '../../types';

interface StrategyModalProps {
  isOpen: boolean;
  onClose: () => void;
  strategy: Strategy | null;
  onSaved: () => void;
}

export const StrategyModal: React.FC<StrategyModalProps> = ({
  isOpen,
  onClose,
  strategy,
  onSaved
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [rules, setRules] = useState<string[]>([]);
  const [newRuleText, setNewRuleText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (strategy) {
      setName(strategy.name);
      setDescription(strategy.description || '');
      setRules((strategy.rules || []).map((r: StrategyRule) => r.rule_text));
    } else {
      setName('');
      setDescription('');
      setRules([
        'Market structure confirmed on entry timeframe',
        'Valid risk to reward ratio of at least 1:2',
        'Stop loss strictly positioned at invalidation swing'
      ]);
    }
  }, [strategy, isOpen]);

  const handleAddRule = () => {
    if (newRuleText.trim()) {
      setRules([...rules, newRuleText.trim()]);
      setNewRuleText('');
    }
  };

  const handleRemoveRule = (index: number) => {
    setRules(rules.filter((_, i) => i !== index));
  };

  const handleRuleChange = (index: number, val: string) => {
    const copy = [...rules];
    copy[index] = val;
    setRules(copy);
  };

  const handleMoveRule = (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === rules.length - 1)) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const copy = [...rules];
    const temp = copy[index];
    copy[index] = copy[targetIndex];
    copy[targetIndex] = temp;
    setRules(copy);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !window.tradingJournal) return;

    setIsSubmitting(true);
    try {
      if (strategy) {
        await window.tradingJournal.strategies.update(
          strategy.id,
          name.trim(),
          description.trim(),
          rules.map(r => ({ text: r }))
        );
      } else {
        await window.tradingJournal.strategies.create(
          name.trim(),
          description.trim(),
          rules
        );
      }
      onSaved();
      onClose();
    } catch (err: any) {
      alert(`Error saving strategy: ${err.message}`);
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
          <Target size={18} color="var(--accent-primary)" />
          <span>{strategy ? 'Edit Strategy' : 'Create New Strategy'}</span>
        </div>
      }
      footer={
        <>
          <button onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={isSubmitting || !name.trim()} className="btn btn-primary">
            {isSubmitting ? 'Saving...' : strategy ? 'Save Changes' : 'Create Strategy'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Strategy Name *</label>
          <input
            type="text"
            required
            placeholder="e.g. London Liquidity Sweep"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input"
            style={{ fontWeight: 600 }}
          />
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Strategy Description & Edge</label>
          <textarea
            placeholder="Explain the entry concept, market conditions required, setup structure, and general philosophy..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="textarea"
            style={{ minHeight: '80px' }}
          />
        </div>

        {/* Structured Rules List */}
        <div>
          <label className="form-label" style={{ marginBottom: '8px', display: 'block' }}>
            Structured Strategy Rules ({rules.length})
          </label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
            {rules.map((rule, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)', width: '20px' }}>
                  {idx + 1}.
                </span>
                <input
                  type="text"
                  value={rule}
                  onChange={(e) => handleRuleChange(idx, e.target.value)}
                  className="input"
                  style={{ flex: 1, fontSize: '13px' }}
                />
                <button
                  type="button"
                  onClick={() => handleMoveRule(idx, 'up')}
                  disabled={idx === 0}
                  className="btn btn-ghost"
                  style={{ padding: '4px 6px', fontSize: '10px' }}
                  title="Move Up"
                >
                  ▲
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveRule(idx, 'down')}
                  disabled={idx === rules.length - 1}
                  className="btn btn-ghost"
                  style={{ padding: '4px 6px', fontSize: '10px' }}
                  title="Move Down"
                >
                  ▼
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveRule(idx)}
                  className="btn btn-ghost"
                  style={{ padding: '4px 6px', color: 'var(--loss)' }}
                  title="Remove Rule"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <input
              type="text"
              placeholder="+ Add a new verifiable strategy rule..."
              value={newRuleText}
              onChange={(e) => setNewRuleText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddRule();
                }
              }}
              className="input"
            />
            <button type="button" onClick={handleAddRule} className="btn btn-secondary">
              <Plus size={14} /> Add
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
