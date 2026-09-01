import React, { useState, useEffect } from 'react';
import { Target, Plus } from 'lucide-react';
import { StrategyCard } from '../components/strategies/StrategyCard';
import { StrategyModal } from '../components/strategies/StrategyModal';
import { Strategy } from '../types';
import { useAccount } from '../context/AccountContext';

export const StrategiesPage: React.FC = () => {
  const { globalRefreshKey, triggerGlobalRefresh } = useAccount();

  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedStrategy, setSelectedStrategy] = useState<Strategy | null>(null);

  useEffect(() => {
    if (!window.tradingJournal) return;
    window.tradingJournal.strategies.getAll().then(setStrategies);
  }, [globalRefreshKey]);

  const handleEdit = (strat: Strategy) => {
    setSelectedStrategy(strat);
    setIsModalOpen(true);
  };

  const handleCreate = () => {
    setSelectedStrategy(null);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Delete this trading strategy? Historical trade reviews will remain saved with their rule snapshots.')) {
      await window.tradingJournal.strategies.delete(id);
      triggerGlobalRefresh();
    }
  };

  return (
    <div className="page-body">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800 }}>Trading Strategies & Playbooks</h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            Define entry and exit criteria, verifiable rules, and measure execution adherence.
          </p>
        </div>

        <button onClick={handleCreate} className="btn btn-primary" style={{ fontSize: '13px', padding: '8px 16px' }}>
          <Plus size={15} strokeWidth={2.5} />
          <span>Add Strategy</span>
        </button>
      </div>

      {strategies.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
          {strategies.map(s => (
            <StrategyCard
              key={s.id}
              strategy={s}
              onView={(_id) => handleEdit(s)}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      ) : (
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <Target size={36} color="var(--text-muted)" style={{ margin: '0 auto 12px auto' }} />
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '6px' }}>No Strategies Defined Yet</h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
            Build your playbook with structured checklists to track process adherence.
          </p>
          <button onClick={handleCreate} className="btn btn-primary" style={{ padding: '9px 20px', gap: '6px' }}>
            <Plus size={15} strokeWidth={2.5} />
            <span>Create First Strategy</span>
          </button>
        </div>
      )}

      {isModalOpen && (
        <StrategyModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          strategy={selectedStrategy}
          onSaved={() => triggerGlobalRefresh()}
        />
      )}
    </div>
  );
};
