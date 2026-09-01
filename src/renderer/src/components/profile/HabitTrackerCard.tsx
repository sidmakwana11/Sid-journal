import React, { useState } from 'react';
import { 
  Flame, 
  Check, 
  Plus, 
  Trash2, 
  Trophy, 
  Sparkles, 
  Activity, 
  Calendar,
  Layers,
  CheckCircle2,
  Circle,
  TrendingUp,
  Award,
  Zap,
  Tag
} from 'lucide-react';
import { ProfileHabit } from '../../types';

interface HabitTrackerCardProps {
  habits: ProfileHabit[];
  onHabitsUpdated: () => void;
}

const PRESET_HABITS = [
  { title: 'Pre-market Prep & News Check', category: 'Trading' },
  { title: 'Strict Max 1% Risk per Trade', category: 'Trading' },
  { title: 'Post-Market Journal & Screenshot Review', category: 'Trading' },
  { title: 'Zero Revenge / FOMO Trades', category: 'Trading' },
  { title: 'Morning Gym & Physical Workout', category: 'Health' },
  { title: 'Read 20 Mins Trading / Psychology Book', category: 'Mindset' },
  { title: 'Night Detachment & Strategy Review', category: 'Mindset' }
];

export const HabitTrackerCard: React.FC<HabitTrackerCardProps> = ({
  habits,
  onHabitsUpdated
}) => {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Trading');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<string>('all');

  // Generate last 7 days including today
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().substring(0, 10);
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
    const dayNum = d.getDate();
    const isToday = i === 6;
    return { dateStr, dayName, dayNum, isToday };
  });

  const todayStr = last7Days[6].dateStr;

  const handleToggleHabit = async (habitId: string, date: string) => {
    try {
      await window.tradingJournal.profile.toggleHabitDate(habitId, date);
      onHabitsUpdated();
    } catch (err) {
      console.error('Failed to toggle habit date:', err);
    }
  };

  const handleAddHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    try {
      setIsSubmitting(true);
      await window.tradingJournal.profile.createHabit({
        title: newTitle.trim(),
        category: newCategory,
        frequency: 'daily'
      });
      setNewTitle('');
      setIsAddOpen(false);
      onHabitsUpdated();
    } catch (err) {
      console.error('Failed to create habit:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddPreset = async (preset: { title: string; category: string }) => {
    try {
      await window.tradingJournal.profile.createHabit({
        title: preset.title,
        category: preset.category,
        frequency: 'daily'
      });
      onHabitsUpdated();
    } catch (err) {
      console.error('Failed to add preset habit:', err);
    }
  };

  const handleDeleteHabit = async (id: string, title: string) => {
    if (!confirm(`Delete habit "${title}"?`)) return;
    try {
      await window.tradingJournal.profile.deleteHabit(id);
      onHabitsUpdated();
    } catch (err) {
      console.error('Failed to delete habit:', err);
    }
  };

  // Stats calculation
  const totalHabits = habits.length;
  const completedTodayCount = habits.filter(h => h.is_completed_today).length;
  const completionPercentage = totalHabits > 0 ? Math.round((completedTodayCount / totalHabits) * 100) : 0;
  const highestStreak = habits.reduce((max, h) => Math.max(max, h.streak_count || 0), 0);

  const categories = ['all', ...Array.from(new Set(habits.map(h => h.category || 'Trading')))];
  const filteredHabits = selectedFilter === 'all' 
    ? habits 
    : habits.filter(h => h.category === selectedFilter);

  const getCategoryBadgeColor = (cat: string) => {
    switch (cat?.toLowerCase()) {
      case 'trading':
        return { bg: 'rgba(56, 189, 248, 0.14)', text: '#38bdf8', border: 'rgba(56, 189, 248, 0.3)' };
      case 'health':
      case 'fitness':
        return { bg: 'rgba(16, 185, 129, 0.14)', text: '#10b981', border: 'rgba(16, 185, 129, 0.3)' };
      case 'mindset':
      case 'psychology':
        return { bg: 'rgba(245, 158, 11, 0.14)', text: '#f59e0b', border: 'rgba(245, 158, 11, 0.3)' };
      case 'learning':
      case 'education':
        return { bg: 'rgba(168, 85, 247, 0.14)', text: '#a855f7', border: 'rgba(168, 85, 247, 0.3)' };
      default:
        return { bg: 'rgba(100, 116, 139, 0.14)', text: '#94a3b8', border: 'rgba(100, 116, 139, 0.3)' };
    }
  };

  return (
    <div
      className="card"
      style={{
        padding: '28px',
        borderRadius: 'var(--radius-xl)',
        background: 'var(--bg-card)',
        border: '1px solid var(--border-card)',
        boxShadow: 'var(--shadow-md)',
        display: 'flex',
        flexDirection: 'column',
        gap: '22px'
      }}
    >
      {/* Header with Title, Progress Bar and Add Button */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: 'var(--radius-lg)',
              background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.22) 0%, rgba(239, 68, 68, 0.25) 100%)',
              border: '1px solid rgba(245, 158, 11, 0.45)',
              color: '#f59e0b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 16px rgba(245, 158, 11, 0.25)'
            }}
          >
            <Flame size={24} className="flame-icon-animated" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 900, margin: 0, color: 'var(--text-primary)' }}>
                Daily Habit & Discipline Tracker
              </h2>
              <span
                style={{
                  background: completionPercentage === 100 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(56, 189, 248, 0.15)',
                  color: completionPercentage === 100 ? 'var(--profit)' : 'var(--accent-primary)',
                  fontSize: '11px',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: '10px',
                  border: '1px solid',
                  borderColor: completionPercentage === 100 ? 'rgba(16, 185, 129, 0.4)' : 'var(--border-color)'
                }}
              >
                {completionPercentage === 100 ? '🏆 100% Done Today' : `${completionPercentage}% Completed`}
              </span>
            </div>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
              Ironclad daily execution routines building unshakeable trading discipline
            </p>
          </div>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => setIsAddOpen(!isAddOpen)}
          style={{
            padding: '8px 16px',
            fontSize: '13px',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <Plus size={15} />
          <span>{isAddOpen ? 'Close Form' : 'Add Habit'}</span>
        </button>
      </div>

      {/* Today's Discipline Progress Bar */}
      <div
        style={{
          padding: '16px 20px',
          background: 'var(--bg-input)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
            <Activity size={16} color="var(--accent-primary)" />
            <span>Today's Execution Velocity: {completedTodayCount} of {totalHabits} Habits Checked</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '12px', fontWeight: 700 }}>
            <span style={{ color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Flame size={13} /> {highestStreak} Day Best Streak
            </span>
            <span style={{ color: 'var(--accent-primary)' }}>
              {completionPercentage}%
            </span>
          </div>
        </div>

        {/* Progress Fill Bar */}
        <div
          style={{
            height: '10px',
            width: '100%',
            background: 'var(--bg-card-alt)',
            borderRadius: '5px',
            overflow: 'hidden',
            border: '1px solid var(--border-subtle)'
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${completionPercentage}%`,
              background: completionPercentage === 100 
                ? 'linear-gradient(90deg, #10b981 0%, #34d399 100%)' 
                : 'linear-gradient(90deg, var(--accent-primary) 0%, #a855f7 100%)',
              boxShadow: completionPercentage === 100 ? '0 0 12px rgba(16, 185, 129, 0.6)' : '0 0 10px var(--accent-glow)',
              transition: 'width 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
          />
        </div>
      </div>

      {/* Add Habit Drawer Form & Presets */}
      {isAddOpen && (
        <div
          style={{
            padding: '20px',
            background: 'var(--bg-input)',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-hover)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            animation: 'fadeIn 0.2s ease-out'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>
              <Sparkles size={16} color="var(--accent-primary)" />
              <span>Add New Daily Discipline Routine</span>
            </div>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setIsAddOpen(false)}
              style={{ fontSize: '11.5px', padding: '3px 8px' }}
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleAddHabit} style={{ display: 'grid', gridTemplateColumns: '1fr 180px auto', gap: '12px' }}>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. 15-min Post Market Execution Log"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              required
              autoFocus
            />

            <select
              className="form-control"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
            >
              <option value="Trading">Trading</option>
              <option value="Health">Health / Fitness</option>
              <option value="Mindset">Mindset / Psychology</option>
              <option value="Learning">Learning / Study</option>
              <option value="General">General Routine</option>
            </select>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting}
              style={{ whiteSpace: 'nowrap', padding: '8px 18px', fontSize: '13px' }}
            >
              {isSubmitting ? 'Saving...' : 'Save Routine'}
            </button>
          </form>

          {/* Quick Preset Buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingTop: '4px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>
              Or add a recommended trader habit preset with 1-click:
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {PRESET_HABITS.map(preset => (
                <button
                  key={preset.title}
                  type="button"
                  onClick={() => handleAddPreset(preset)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: '11.5px',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--accent-primary)';
                    e.currentTarget.style.color = 'var(--accent-primary)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-subtle)';
                    e.currentTarget.style.color = 'var(--text-secondary)';
                  }}
                >
                  <Plus size={11} />
                  <span>{preset.title}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Category Filter Pills */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '2px' }}>
          {categories.map(cat => {
            const isActive = selectedFilter === cat;
            const count = cat === 'all' ? habits.length : habits.filter(h => h.category === cat).length;

            return (
              <button
                key={cat}
                onClick={() => setSelectedFilter(cat)}
                style={{
                  padding: '4px 12px',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '11.5px',
                  fontWeight: isActive ? 800 : 600,
                  cursor: 'pointer',
                  border: '1px solid',
                  borderColor: isActive ? 'var(--accent-primary)' : 'var(--border-subtle)',
                  background: isActive ? 'var(--accent-primary-subtle)' : 'var(--bg-input)',
                  color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  transition: 'all 0.15s ease'
                }}
              >
                <span>{cat === 'all' ? 'All Habits' : cat}</span>
                <span style={{ fontSize: '10px', opacity: 0.8 }}>({count})</span>
              </button>
            );
          })}
        </div>

        <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
          Click any day square to check/uncheck
        </span>
      </div>

      {/* 7-Day Habit Matrix Grid */}
      <div
        style={{
          overflowX: 'auto',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-subtle)',
          background: 'var(--bg-input)'
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-card-alt)' }}>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', width: '38%' }}>
                Habit / Routine
              </th>
              <th style={{ padding: '14px 12px', fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', textAlign: 'center', width: '12%' }}>
                Streak
              </th>
              {last7Days.map(day => (
                <th
                  key={day.dateStr}
                  style={{
                    padding: '10px 8px',
                    textAlign: 'center',
                    width: '7%',
                    background: day.isToday ? 'rgba(56, 189, 248, 0.12)' : 'transparent',
                    borderLeft: '1px solid var(--border-subtle)'
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                    <span style={{ fontSize: '10.5px', color: day.isToday ? 'var(--accent-primary)' : 'var(--text-muted)', fontWeight: 700 }}>
                      {day.dayName}
                    </span>
                    <span style={{ fontSize: '13px', fontWeight: 900, color: day.isToday ? 'var(--accent-primary)' : 'var(--text-primary)' }}>
                      {day.dayNum}
                    </span>
                    {day.isToday && (
                      <span style={{ fontSize: '8.5px', fontWeight: 900, color: 'var(--accent-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        TODAY
                      </span>
                    )}
                  </div>
                </th>
              ))}
              <th style={{ padding: '14px 12px', textAlign: 'center', width: '6%', borderLeft: '1px solid var(--border-subtle)' }} />
            </tr>
          </thead>

          <tbody>
            {filteredHabits.length === 0 ? (
              <tr>
                <td colSpan={10} style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                  No habits found in this category. Click <strong>Add Habit</strong> above to create one.
                </td>
              </tr>
            ) : (
              filteredHabits.map((habit, idx) => {
                const catStyle = getCategoryBadgeColor(habit.category);
                const currentStreak = habit.streak_count || 0;
                const isStreakActive = currentStreak > 0;

                return (
                  <tr
                    key={habit.id}
                    style={{
                      borderBottom: idx === filteredHabits.length - 1 ? 'none' : '1px solid var(--border-subtle)',
                      background: idx % 2 === 0 ? 'transparent' : 'rgba(0, 0, 0, 0.02)',
                      transition: 'background 0.15s ease'
                    }}
                  >
                    {/* Habit Title & Category */}
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span
                          style={{
                            fontSize: '9.5px',
                            fontWeight: 800,
                            padding: '2px 7px',
                            borderRadius: '5px',
                            background: catStyle.bg,
                            color: catStyle.text,
                            border: `1px solid ${catStyle.border}`,
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em'
                          }}
                        >
                          {habit.category}
                        </span>
                        <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {habit.title}
                        </span>
                      </div>
                    </td>

                    {/* Streak Count */}
                    <td style={{ padding: '14px 12px', textAlign: 'center' }}>
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '3px 9px',
                          borderRadius: '12px',
                          background: isStreakActive ? 'rgba(245, 158, 11, 0.15)' : 'var(--bg-card-alt)',
                          border: '1px solid',
                          borderColor: isStreakActive ? 'rgba(245, 158, 11, 0.35)' : 'var(--border-subtle)',
                          color: isStreakActive ? '#f59e0b' : 'var(--text-muted)',
                          fontSize: '11.5px',
                          fontWeight: 800
                        }}
                      >
                        <Flame size={12} className={isStreakActive ? 'flame-icon-animated' : ''} />
                        <span>{currentStreak}d</span>
                      </div>
                    </td>

                    {/* 7 Days Matrix Checkboxes */}
                    {last7Days.map(day => {
                      const isDone = Boolean(habit.recent_history?.[day.dateStr]);

                      return (
                        <td
                          key={day.dateStr}
                          style={{
                            padding: '8px',
                            textAlign: 'center',
                            background: day.isToday ? 'rgba(56, 189, 248, 0.05)' : 'transparent',
                            borderLeft: '1px solid var(--border-subtle)'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'center' }}>
                            <button
                              type="button"
                              onClick={() => handleToggleHabit(habit.id, day.dateStr)}
                              className={`habit-checkbox-btn ${isDone ? 'completed' : ''} ${day.isToday ? 'today-highlight' : ''}`}
                              title={`${habit.title} on ${day.dateStr}: ${isDone ? 'Completed' : 'Not completed'}`}
                            >
                              {isDone && <Check size={16} strokeWidth={3} />}
                            </button>
                          </div>
                        </td>
                      );
                    })}

                    {/* Delete Action */}
                    <td style={{ padding: '14px 12px', textAlign: 'center', borderLeft: '1px solid var(--border-subtle)' }}>
                      <button
                        type="button"
                        onClick={() => handleDeleteHabit(habit.id, habit.title)}
                        className="btn btn-ghost"
                        style={{ padding: '5px', color: 'var(--text-muted)' }}
                        title="Delete Habit"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
