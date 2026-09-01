import React, { useState } from 'react';
import { 
  Target, 
  Plus, 
  Sparkles, 
  Calendar, 
  CheckCircle, 
  CheckCircle2, 
  Circle, 
  Trash2, 
  Edit3, 
  ChevronRight, 
  Clock, 
  Award, 
  Zap, 
  TrendingUp, 
  X, 
  Save, 
  Compass, 
  Layers,
  Flag,
  AlertCircle,
  Check,
  Mountain,
  Rocket,
  Eye,
  BarChart3,
  BookOpen,
  Heart,
  Brain,
  Sun
} from 'lucide-react';
import { ProfileGoal } from '../../types';

interface GoalsManagerProps {
  goals: ProfileGoal[];
  onGoalsUpdated: () => void;
}

const PRESET_GOALS = [
  { title: 'Pass 100K FTMO / Prop Evaluation Challenge', tier: 'yearly' as const, category: 'Trading', progress: 65, desc: 'Target 10% profit with max 5% daily loss limit' },
  { title: 'Compound Capital to $100,000 AUM', tier: 'lifetime' as const, category: 'Trading', progress: 30, desc: 'Scale account equity systematically via 1.5% weekly compounding' },
  { title: 'Maintain Strict 2.0+ R-Multiple Average', tier: 'monthly' as const, category: 'Trading', progress: 80, desc: 'Only enter setups with clean 1:2+ risk-to-reward asymmetry' },
  { title: 'Zero Rule Violations for 30 Consecutive Days', tier: 'monthly' as const, category: 'Mindset', progress: 90, desc: 'No revenge trades, no premature closing, follow playbook rules' },
  { title: 'Log & Screenshot 100% of Trade Executions', tier: 'daily' as const, category: 'Trading', progress: 100, desc: 'Execute daily trade review routine without skipping' }
];

const CATEGORIES = [
  { id: 'Trading', label: 'Trading & Capital', icon: BarChart3, color: '#38bdf8' },
  { id: 'Education', label: 'Quant Study & Math', icon: BookOpen, color: '#a855f7' },
  { id: 'Fitness', label: 'Fitness & Health', icon: Heart, color: '#f43f5e' },
  { id: 'Mindset', label: 'Psychology & Discipline', icon: Brain, color: '#10b981' },
  { id: 'Personal', label: 'Personal & Lifestyle', icon: Sun, color: '#f59e0b' }
];

export const GoalsManager: React.FC<GoalsManagerProps> = ({
  goals,
  onGoalsUpdated
}) => {
  const [activeTier, setActiveTier] = useState<'all' | 'lifetime' | 'yearly' | 'monthly' | 'daily'>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<ProfileGoal | null>(null);

  // Form State
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formTier, setFormTier] = useState<'lifetime' | 'yearly' | 'monthly' | 'daily'>('yearly');
  const [formCategory, setFormCategory] = useState('Trading');
  const [formTargetDate, setFormTargetDate] = useState('');
  const [formProgress, setFormProgress] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const openAddModal = (tierPreset?: 'lifetime' | 'yearly' | 'monthly' | 'daily') => {
    setEditingGoal(null);
    setFormTitle('');
    setFormDesc('');
    setFormTier(tierPreset || (activeTier !== 'all' ? activeTier : 'yearly'));
    setFormCategory('Trading');
    setFormTargetDate('');
    setFormProgress(0);
    setErrorMsg(null);
    setIsAddModalOpen(true);
  };

  const openEditModal = (goal: ProfileGoal) => {
    setEditingGoal(goal);
    setFormTitle(goal.title);
    setFormDesc(goal.description || '');
    setFormTier(goal.tier);
    setFormCategory(goal.category || 'Trading');
    setFormTargetDate(goal.target_date || '');
    setFormProgress(goal.progress || 0);
    setErrorMsg(null);
    setIsAddModalOpen(true);
  };

  const handleApplyPreset = (preset: typeof PRESET_GOALS[0]) => {
    setFormTitle(preset.title);
    setFormTier(preset.tier);
    setFormCategory(preset.category);
    setFormProgress(preset.progress);
    setFormDesc(preset.desc);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      setErrorMsg('Please enter a goal title.');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg(null);

      if (editingGoal) {
        await window.tradingJournal.profile.updateGoal(editingGoal.id, {
          title: formTitle.trim(),
          description: formDesc.trim() || null,
          tier: formTier,
          category: formCategory,
          target_date: formTargetDate || null,
          progress: Number(formProgress),
          status: Number(formProgress) >= 100 ? 'completed' : 'active'
        });
        showToast('🎯 Goal updated successfully');
      } else {
        await window.tradingJournal.profile.createGoal({
          title: formTitle.trim(),
          description: formDesc.trim() || null,
          tier: formTier,
          category: formCategory,
          target_date: formTargetDate || null,
          progress: Number(formProgress),
          status: Number(formProgress) >= 100 ? 'completed' : 'active'
        });
        showToast('🎯 New Goal created and active!');
      }

      setIsAddModalOpen(false);
      onGoalsUpdated();
    } catch (err: any) {
      console.error('Failed to save goal:', err);
      setErrorMsg(err.message || 'Failed to save goal');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleComplete = async (goal: ProfileGoal) => {
    try {
      const isCurrentlyCompleted = goal.status === 'completed' || goal.progress >= 100;
      const newProgress = isCurrentlyCompleted ? 0 : 100;
      const newStatus = isCurrentlyCompleted ? 'active' : 'completed';

      await window.tradingJournal.profile.updateGoal(goal.id, {
        progress: newProgress,
        status: newStatus
      });
      showToast(isCurrentlyCompleted ? 'Goal marked active' : '🎉 Goal completed!');
      onGoalsUpdated();
    } catch (err) {
      console.error('Failed to toggle goal status:', err);
    }
  };

  const handleQuickProgress = async (goal: ProfileGoal, delta: number) => {
    try {
      const current = goal.progress || 0;
      const nextProgress = Math.max(0, Math.min(100, current + delta));
      const nextStatus = nextProgress >= 100 ? 'completed' : 'active';

      await window.tradingJournal.profile.updateGoal(goal.id, {
        progress: nextProgress,
        status: nextStatus
      });
      onGoalsUpdated();
    } catch (err) {
      console.error('Failed to adjust goal progress:', err);
    }
  };

  const handleDeleteGoal = async (id: string, title: string) => {
    if (!confirm(`Delete goal "${title}"?`)) return;
    try {
      await window.tradingJournal.profile.deleteGoal(id);
      showToast('Goal deleted');
      onGoalsUpdated();
    } catch (err) {
      console.error('Failed to delete goal:', err);
    }
  };

  const tiers: { id: 'all' | 'lifetime' | 'yearly' | 'monthly' | 'daily'; label: string; icon: any; color: string; desc: string }[] = [
    { id: 'all', label: 'All Goals', icon: Compass, color: 'var(--accent-primary)', desc: 'Complete roadmap' },
    { id: 'lifetime', label: '🌟 Lifetime Summit', icon: Mountain, color: '#a855f7', desc: 'Ultimate vision & wealth' },
    { id: 'yearly', label: '🎯 Yearly Milestones', icon: Target, color: '#38bdf8', desc: '2026 Strategic targets' },
    { id: 'monthly', label: '🚀 Monthly Sprints', icon: Rocket, color: '#10b981', desc: 'Active month milestones' },
    { id: 'daily', label: '⚡ Daily Targets', icon: Zap, color: '#f59e0b', desc: 'Everyday execution focus' }
  ];

  const filteredGoals = activeTier === 'all'
    ? goals
    : goals.filter(g => g.tier === activeTier);

  const getTierStats = (tier: 'lifetime' | 'yearly' | 'monthly' | 'daily') => {
    const tierGoals = goals.filter(g => g.tier === tier);
    const total = tierGoals.length;
    const completed = tierGoals.filter(g => g.status === 'completed' || g.progress >= 100).length;
    const avgProgress = total > 0 ? Math.round(tierGoals.reduce((sum, g) => sum + (g.progress || 0), 0) / total) : 0;
    return { total, completed, avgProgress };
  };

  const getProgressBarColor = (progress: number, isCompleted: boolean) => {
    if (isCompleted || progress >= 100) return '#10b981';
    if (progress >= 70) return 'var(--accent-primary)';
    if (progress >= 40) return '#f59e0b';
    return '#a855f7';
  };

  const formatDate = (isoStr?: string) => {
    if (!isoStr) return null;
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return isoStr;
    }
  };

  // Preview properties
  const previewProgressColor = getProgressBarColor(formProgress, formProgress >= 100);
  const previewTierBadge = {
    lifetime: { text: 'Lifetime Summit', color: '#a855f7', bg: 'rgba(168, 85, 247, 0.16)' },
    yearly: { text: 'Yearly Milestone', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.16)' },
    monthly: { text: 'Monthly Sprint', color: '#10b981', bg: 'rgba(16, 185, 129, 0.16)' },
    daily: { text: 'Daily Target', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.16)' }
  }[formTier];

  return (
    <div
      className="card"
      style={{
        padding: '30px',
        borderRadius: 'var(--radius-xl)',
        background: 'var(--bg-card)',
        border: '1px solid var(--border-card)',
        boxShadow: 'var(--shadow-lg)',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px'
      }}
    >
      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: '24px',
            right: '32px',
            zIndex: 9999,
            padding: '12px 20px',
            borderRadius: 'var(--radius-lg)',
            background: 'rgba(16, 185, 129, 0.95)',
            color: '#ffffff',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '13px',
            fontWeight: 800,
            animation: 'fadeIn 0.2s ease-out'
          }}
        >
          <CheckCircle2 size={16} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header with Title and Add Goal Button */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.25) 0%, rgba(56, 189, 248, 0.25) 100%)',
              border: '1px solid rgba(168, 85, 247, 0.5)',
              color: '#a855f7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 18px rgba(168, 85, 247, 0.3)'
            }}
          >
            <Target size={26} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h2 style={{ fontSize: '22px', fontWeight: 900, margin: 0, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                Strategic Goals & Execution Pyramid
              </h2>
              <span
                style={{
                  background: 'rgba(168, 85, 247, 0.15)',
                  color: '#a855f7',
                  fontSize: '11px',
                  fontWeight: 800,
                  padding: '3px 10px',
                  borderRadius: '10px',
                  border: '1px solid rgba(168, 85, 247, 0.35)'
                }}
              >
                {goals.length} Goals Active
              </span>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
              Hierarchical roadmap spanning lifetime wealth summits down to daily execution targets
            </p>
          </div>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => openAddModal()}
          style={{
            padding: '9px 20px',
            fontSize: '13px',
            fontWeight: 700,
            borderRadius: 'var(--radius-lg)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 4px 16px var(--accent-glow)'
          }}
        >
          <Plus size={16} />
          <span>Add Goal Target</span>
        </button>
      </div>

      {/* 4 Tier Pyramid Overview Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '14px' }}>
        {(['lifetime', 'yearly', 'monthly', 'daily'] as const).map(tier => {
          const stats = getTierStats(tier);
          const isSelected = activeTier === tier;

          const meta = {
            lifetime: { title: 'Lifetime Summit', icon: Mountain, color: '#a855f7', bg: 'rgba(168, 85, 247, 0.14)', desc: 'Ultimate Wealth & Freedom' },
            yearly: { title: 'Yearly (2026)', icon: Target, color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.14)', desc: 'Annual Performance Targets' },
            monthly: { title: 'Monthly Sprints', icon: Rocket, color: '#10b981', bg: 'rgba(16, 185, 129, 0.14)', desc: 'Active Sprint Milestones' },
            daily: { title: 'Daily Execution', icon: Zap, color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.14)', desc: 'Habitual Process Goals' }
          }[tier];

          const IconComp = meta.icon;

          return (
            <div
              key={tier}
              onClick={() => setActiveTier(activeTier === tier ? 'all' : tier)}
              className="profile-interactive-card"
              style={{
                padding: '16px 18px',
                borderRadius: 'var(--radius-xl)',
                background: isSelected ? meta.bg : 'var(--bg-input)',
                border: '2px solid',
                borderColor: isSelected ? meta.color : 'var(--border-subtle)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                boxShadow: isSelected ? `0 0 18px ${meta.color}35` : 'none',
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '8px',
                      background: `${meta.color}22`,
                      color: meta.color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <IconComp size={15} />
                  </div>
                  <span style={{ fontSize: '12px', fontWeight: 900, textTransform: 'uppercase', color: meta.color, letterSpacing: '0.04em' }}>
                    {meta.title}
                  </span>
                </div>
                
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: '6px',
                    background: 'var(--bg-card)',
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border-subtle)'
                  }}
                >
                  {stats.completed}/{stats.total}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '22px', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                  {stats.avgProgress}% <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>Avg</span>
                </span>
                <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                  {stats.total} total targets
                </span>
              </div>

              {/* Progress Thick Track */}
              <div style={{ height: '6px', background: 'var(--bg-card)', borderRadius: '3px', overflow: 'hidden', border: '1px solid var(--border-subtle)' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${stats.avgProgress}%`,
                    background: meta.color,
                    boxShadow: `0 0 10px ${meta.color}77`,
                    transition: 'width 0.35s ease'
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Tier Filter Tabs */}
      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '2px', flexWrap: 'wrap' }}>
        {tiers.map(t => {
          const isActive = activeTier === t.id;
          const count = t.id === 'all' ? goals.length : goals.filter(g => g.tier === t.id).length;

          return (
            <button
              key={t.id}
              onClick={() => setActiveTier(t.id)}
              style={{
                padding: '7px 16px',
                borderRadius: 'var(--radius-md)',
                fontSize: '12px',
                fontWeight: isActive ? 900 : 600,
                cursor: 'pointer',
                border: '1px solid',
                borderColor: isActive ? t.color : 'var(--border-subtle)',
                background: isActive ? `${t.color}18` : 'var(--bg-input)',
                color: isActive ? t.color : 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.15s ease',
                boxShadow: isActive ? `0 0 12px ${t.color}35` : 'none'
              }}
            >
              <span>{t.label}</span>
              <span
                style={{
                  fontSize: '10.5px',
                  padding: '1px 6px',
                  borderRadius: '6px',
                  background: isActive ? 'rgba(0,0,0,0.2)' : 'var(--bg-card-alt)',
                  opacity: 0.9,
                  fontWeight: 700
                }}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Goal Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '16px' }}>
        {filteredGoals.length === 0 ? (
          <div
            style={{
              gridColumn: '1 / -1',
              padding: '60px 24px',
              textAlign: 'center',
              color: 'var(--text-muted)',
              background: 'var(--bg-input)',
              borderRadius: 'var(--radius-xl)',
              border: '1px dashed var(--border-color)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px'
            }}
          >
            <Target size={42} style={{ opacity: 0.35, color: 'var(--accent-primary)' }} />
            <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
              No goals in this tier yet
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0, maxWidth: '420px' }}>
              Define your roadmap milestones and targets to stay laser-focused on execution.
            </p>
            <button
              className="btn btn-primary"
              onClick={() => openAddModal(activeTier !== 'all' ? activeTier : 'yearly')}
              style={{ marginTop: '6px', fontSize: '13px' }}
            >
              <Plus size={15} />
              <span>Create Goal in this Tier</span>
            </button>
          </div>
        ) : (
          filteredGoals.map(goal => {
            const isCompleted = goal.status === 'completed' || (goal.progress || 0) >= 100;
            const progress = Math.min(100, Math.max(0, goal.progress || 0));

            const tierBadge = {
              lifetime: { text: 'Lifetime Summit', color: '#a855f7', bg: 'rgba(168, 85, 247, 0.16)' },
              yearly: { text: 'Yearly Milestone', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.16)' },
              monthly: { text: 'Monthly Sprint', color: '#10b981', bg: 'rgba(16, 185, 129, 0.16)' },
              daily: { text: 'Daily Target', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.16)' }
            }[goal.tier] || { text: goal.tier, color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.16)' };

            const progressColor = getProgressBarColor(progress, isCompleted);

            return (
              <div
                key={goal.id}
                className="profile-interactive-card"
                style={{
                  padding: '20px 22px',
                  borderRadius: 'var(--radius-xl)',
                  background: isCompleted ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, var(--bg-card-alt) 100%)' : 'var(--bg-input)',
                  border: '1px solid',
                  borderColor: isCompleted ? 'rgba(16, 185, 129, 0.5)' : 'var(--border-subtle)',
                  boxShadow: isCompleted ? '0 4px 18px rgba(16, 185, 129, 0.12)' : 'var(--shadow-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                  position: 'relative'
                }}
              >
                {/* Left Colored Accent Strip */}
                <div
                  style={{
                    position: 'absolute',
                    top: '16px',
                    bottom: '16px',
                    left: 0,
                    width: '4px',
                    borderRadius: '0 4px 4px 0',
                    background: progressColor
                  }}
                />

                {/* Card Top: Badges & Actions */}
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px', paddingLeft: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 900,
                        padding: '2px 8px',
                        borderRadius: '6px',
                        background: tierBadge.bg,
                        color: tierBadge.color,
                        border: `1px solid ${tierBadge.color}35`,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em'
                      }}
                    >
                      {tierBadge.text}
                    </span>

                    {goal.category && (
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '6px',
                          background: 'var(--bg-card)',
                          color: 'var(--text-muted)',
                          border: '1px solid var(--border-subtle)'
                        }}
                      >
                        {goal.category}
                      </span>
                    )}

                    {isCompleted ? (
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 900,
                          padding: '2px 8px',
                          borderRadius: '6px',
                          background: 'rgba(16, 185, 129, 0.2)',
                          color: 'var(--profit)',
                          border: '1px solid rgba(16, 185, 129, 0.4)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <CheckCircle2 size={11} />
                        <span>COMPLETED</span>
                      </span>
                    ) : (
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 800,
                          padding: '2px 8px',
                          borderRadius: '6px',
                          background: 'rgba(56, 189, 248, 0.12)',
                          color: 'var(--accent-primary)',
                          border: '1px solid var(--border-color)'
                        }}
                      >
                        {progress}% IN PROGRESS
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <button
                      type="button"
                      onClick={() => openEditModal(goal)}
                      className="btn btn-ghost"
                      style={{ padding: '4px', color: 'var(--text-secondary)' }}
                      title="Edit Goal"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteGoal(goal.id, goal.title)}
                      className="btn btn-ghost"
                      style={{ padding: '4px', color: 'var(--text-muted)' }}
                      title="Delete Goal"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Title and Description */}
                <div style={{ paddingLeft: '6px' }}>
                  <h3
                    style={{
                      fontSize: '16px',
                      fontWeight: 800,
                      color: isCompleted ? 'var(--text-secondary)' : 'var(--text-primary)',
                      textDecoration: isCompleted ? 'line-through' : 'none',
                      margin: '0 0 6px 0',
                      lineHeight: 1.35
                    }}
                  >
                    {goal.title}
                  </h3>
                  {goal.description && (
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.45 }}>
                      {goal.description}
                    </p>
                  )}
                </div>

                {/* Target Date Pill */}
                {goal.target_date && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', color: 'var(--text-muted)', paddingLeft: '6px' }}>
                    <Calendar size={13} />
                    <span>Target Date: <strong>{formatDate(goal.target_date)}</strong></span>
                  </div>
                )}

                {/* Progress Bar & Quick Adjusters */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '4px', paddingLeft: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', fontWeight: 800 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Progress Velocity</span>
                    <span style={{ color: progressColor, fontWeight: 900 }}>{progress}% Completed</span>
                  </div>

                  {/* High Contrast Glowing Progress Track */}
                  <div style={{ height: '8px', background: 'var(--bg-card)', borderRadius: '4px', overflow: 'hidden', border: '1px solid var(--border-subtle)' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${progress}%`,
                        background: progressColor,
                        boxShadow: `0 0 10px ${progressColor}66`,
                        transition: 'width 0.28s cubic-bezier(0.16, 1, 0.3, 1)'
                      }}
                    />
                  </div>

                  {/* Adjuster Step Buttons & Complete Toggle */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '4px' }}>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button
                        type="button"
                        onClick={() => handleQuickProgress(goal, -10)}
                        className="btn btn-ghost"
                        style={{ padding: '3px 8px', fontSize: '11px', borderRadius: '5px', fontWeight: 700 }}
                        title="Step -10%"
                      >
                        -10%
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickProgress(goal, 10)}
                        className="btn btn-ghost"
                        style={{ padding: '3px 8px', fontSize: '11px', borderRadius: '5px', fontWeight: 700 }}
                        title="Step +10%"
                      >
                        +10%
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickProgress(goal, 25)}
                        className="btn btn-ghost"
                        style={{ padding: '3px 8px', fontSize: '11px', borderRadius: '5px', fontWeight: 700 }}
                        title="Step +25%"
                      >
                        +25%
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleComplete(goal)}
                      style={{
                        padding: '4px 12px',
                        borderRadius: 'var(--radius-md)',
                        fontSize: '11.5px',
                        fontWeight: 800,
                        cursor: 'pointer',
                        border: '1px solid',
                        borderColor: isCompleted ? 'var(--profit)' : 'var(--border-color)',
                        background: isCompleted ? 'rgba(16, 185, 129, 0.2)' : 'var(--bg-card)',
                        color: isCompleted ? 'var(--profit)' : 'var(--text-secondary)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        transition: 'all 0.15s ease',
                        boxShadow: isCompleted ? '0 0 10px rgba(16, 185, 129, 0.25)' : 'none'
                      }}
                    >
                      <Check size={13} strokeWidth={isCompleted ? 3 : 2} />
                      <span>{isCompleted ? '✓ Done' : 'Mark Done'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Luxury Add / Edit Goal Modal */}
      {isAddModalOpen && (
        <div className="modal-overlay" onClick={() => setIsAddModalOpen(false)}>
          <div
            className="modal-content"
            style={{
              maxWidth: '680px',
              width: '94%',
              maxHeight: '92vh',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
              padding: '30px',
              borderRadius: 'var(--radius-xl)',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-card)',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.6)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="modal-header" style={{ paddingBottom: '16px', borderBottom: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '14px',
                    background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.3) 0%, rgba(56, 189, 248, 0.3) 100%)',
                    border: '1px solid rgba(168, 85, 247, 0.5)',
                    color: '#a855f7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 0 16px rgba(168, 85, 247, 0.3)'
                  }}
                >
                  <Target size={24} />
                </div>
                <div>
                  <h2 style={{ fontSize: '20px', fontWeight: 900, margin: 0, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                    {editingGoal ? 'Edit Strategic Goal Target' : 'Define New Goal Target'}
                  </h2>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '3px 0 0 0' }}>
                    Configure tier timeline, metrics, progress velocity, and action plan
                  </p>
                </div>
              </div>
              <button className="btn btn-ghost" onClick={() => setIsAddModalOpen(false)} style={{ padding: '8px', borderRadius: '8px' }}>
                <X size={19} />
              </button>
            </div>

            {/* LIVE CARD PREVIEW BANNER */}
            <div
              style={{
                padding: '16px 18px',
                borderRadius: 'var(--radius-lg)',
                background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.03) 0%, var(--bg-input) 100%)',
                border: `1.5px solid ${previewProgressColor}45`,
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                boxShadow: `0 4px 18px ${previewProgressColor}15`
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Eye size={13} color="var(--text-muted)" />
                  <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em' }}>
                    Live Goal Card Preview
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <span
                    style={{
                      fontSize: '9.5px',
                      fontWeight: 900,
                      padding: '2px 7px',
                      borderRadius: '5px',
                      background: previewTierBadge.bg,
                      color: previewTierBadge.color,
                      border: `1px solid ${previewTierBadge.color}40`,
                      textTransform: 'uppercase'
                    }}
                  >
                    {previewTierBadge.text}
                  </span>
                  <span
                    style={{
                      fontSize: '9.5px',
                      fontWeight: 700,
                      padding: '2px 7px',
                      borderRadius: '5px',
                      background: 'var(--bg-card)',
                      color: 'var(--text-secondary)',
                      border: '1px solid var(--border-subtle)'
                    }}
                  >
                    {formCategory}
                  </span>
                </div>
              </div>

              <div>
                <h4 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 3px 0' }}>
                  {formTitle.trim() || 'Enter Goal Title Below...'}
                </h4>
                {formDesc && (
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
                    {formDesc}
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 800 }}>
                  <span style={{ color: 'var(--text-muted)' }}>Progress Completion</span>
                  <span style={{ color: previewProgressColor }}>{formProgress}%</span>
                </div>
                <div style={{ height: '6px', background: 'var(--bg-card)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${formProgress}%`, background: previewProgressColor, transition: 'width 0.2s ease' }} />
                </div>
              </div>
            </div>

            {errorMsg && (
              <div
                style={{
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(244, 63, 94, 0.15)',
                  border: '1px solid rgba(244, 63, 94, 0.35)',
                  color: '#f43f5e',
                  fontSize: '12.5px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <AlertCircle size={16} />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSaveGoal} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* 1. Title */}
              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 800, fontSize: '13px' }}>
                  Goal Title <span style={{ color: 'var(--loss)' }}>*</span>
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Pass 100K FTMO / Prop Evaluation Challenge"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  required
                  autoFocus
                  style={{ fontSize: '14px', padding: '11px 14px', borderRadius: 'var(--radius-md)' }}
                />
              </div>

              {/* 2. Presets */}
              {!editingGoal && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    ⚡ 1-Click Trader Goal Presets:
                  </span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {PRESET_GOALS.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleApplyPreset(preset)}
                        className="btn btn-ghost"
                        style={{
                          padding: '5px 10px',
                          borderRadius: '8px',
                          background: 'var(--bg-input)',
                          border: '1px solid var(--border-subtle)',
                          fontSize: '11.5px',
                          color: 'var(--text-secondary)',
                          cursor: 'pointer',
                          textAlign: 'left',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px'
                        }}
                      >
                        <Plus size={12} color="var(--accent-primary)" />
                        <span>{preset.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. Visual Tier Selector Grid */}
              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 800, fontSize: '13px' }}>
                  Roadmap Tier & Vision
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
                  {[
                    { id: 'lifetime', label: '🌟 Lifetime Summit', desc: 'Financial Freedom & Mastery', color: '#a855f7' },
                    { id: 'yearly', label: '🎯 Yearly (2026)', desc: 'Major Strategic Milestones', color: '#38bdf8' },
                    { id: 'monthly', label: '🚀 Monthly Sprint', desc: 'High-Impact Focused Push', color: '#10b981' },
                    { id: 'daily', label: '⚡ Daily Target', desc: 'Process & Habit Execution', color: '#f59e0b' }
                  ].map(t => {
                    const isSelected = formTier === t.id;
                    return (
                      <div
                        key={t.id}
                        onClick={() => setFormTier(t.id as any)}
                        style={{
                          padding: '12px 14px',
                          borderRadius: 'var(--radius-lg)',
                          background: isSelected ? `${t.color}18` : 'var(--bg-input)',
                          border: '1.5px solid',
                          borderColor: isSelected ? t.color : 'var(--border-subtle)',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '2px',
                          boxShadow: isSelected ? `0 0 12px ${t.color}35` : 'none',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: '13px', fontWeight: 800, color: isSelected ? t.color : 'var(--text-primary)' }}>
                            {t.label}
                          </span>
                          {isSelected && <Check size={14} color={t.color} strokeWidth={3} />}
                        </div>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          {t.desc}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 4. Category Pills Selector */}
              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 800, fontSize: '13px' }}>
                  Category
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {CATEGORIES.map(cat => {
                    const isSelected = formCategory === cat.id;
                    const IconComp = cat.icon;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setFormCategory(cat.id)}
                        style={{
                          padding: '7px 14px',
                          borderRadius: 'var(--radius-md)',
                          background: isSelected ? `${cat.color}22` : 'var(--bg-input)',
                          border: '1px solid',
                          borderColor: isSelected ? cat.color : 'var(--border-subtle)',
                          color: isSelected ? cat.color : 'var(--text-secondary)',
                          fontSize: '12px',
                          fontWeight: isSelected ? 800 : 600,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <IconComp size={14} />
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5. Target Date & Progress Velocity */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800, fontSize: '12.5px' }}>
                    Target Completion Date
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    value={formTargetDate}
                    onChange={(e) => setFormTargetDate(e.target.value)}
                    style={{ padding: '9px 12px' }}
                  />
                </div>

                <div className="form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="form-label" style={{ fontWeight: 800, fontSize: '12.5px', margin: 0 }}>
                      Progress Velocity
                    </label>
                    <span style={{ fontSize: '13px', fontWeight: 900, color: previewProgressColor }}>
                      {formProgress}%
                    </span>
                  </div>

                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={formProgress}
                    onChange={(e) => setFormProgress(Number(e.target.value))}
                    style={{ width: '100%', marginTop: '8px' }}
                  />

                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '4px' }}>
                    {[0, 25, 50, 75, 100].map(val => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setFormProgress(val)}
                        className="btn btn-ghost"
                        style={{
                          padding: '2px 6px',
                          fontSize: '10.5px',
                          borderRadius: '4px',
                          color: formProgress === val ? previewProgressColor : 'var(--text-muted)',
                          fontWeight: formProgress === val ? 900 : 600
                        }}
                      >
                        {val}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 6. Execution Plan */}
              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 800, fontSize: '12.5px' }}>
                  Execution Strategy & Action Steps (Optional)
                </label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="Detail the exact rules, risk parameters, or steps required to lock in this goal..."
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  style={{ padding: '10px 12px', lineHeight: 1.4 }}
                />
              </div>

              {/* Modal Footer */}
              <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', paddingTop: '12px', borderTop: '1px solid var(--border-subtle)' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsAddModalOpen(false)}
                  disabled={isSubmitting}
                  style={{ padding: '9px 18px' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSubmitting}
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 24px', fontSize: '13.5px', fontWeight: 800 }}
                >
                  <Save size={16} />
                  <span>{isSubmitting ? 'Saving...' : editingGoal ? 'Update Goal Target' : 'Save Goal Target'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
