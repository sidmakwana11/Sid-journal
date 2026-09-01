import React, { useState } from 'react';
import { 
  Award, 
  Trophy, 
  ShieldCheck, 
  TrendingUp, 
  GraduationCap, 
  Flame, 
  Star, 
  Zap, 
  Target, 
  Plus, 
  Trash2, 
  Calendar, 
  X, 
  Save, 
  Sparkles,
  Edit3,
  Pin,
  Check,
  CheckCircle2,
  AlertCircle,
  Medal,
  Crown,
  Eye,
  BarChart3,
  BookOpen,
  Heart,
  Brain,
  Sun
} from 'lucide-react';
import { ProfileAchievement } from '../../types';

interface AchievementsShowcaseProps {
  achievements: ProfileAchievement[];
  onAchievementsUpdated: () => void;
}

const ICON_MAP: Record<string, { icon: any; label: string }> = {
  Trophy: { icon: Trophy, label: 'Trophy' },
  Award: { icon: Award, label: 'Award' },
  ShieldCheck: { icon: ShieldCheck, label: 'Shield' },
  TrendingUp: { icon: TrendingUp, label: 'Growth' },
  GraduationCap: { icon: GraduationCap, label: 'Degree' },
  Flame: { icon: Flame, label: 'Streak' },
  Star: { icon: Star, label: 'Honor' },
  Zap: { icon: Zap, label: 'Speed' },
  Target: { icon: Target, label: 'Precision' }
};

const COLOR_OPTIONS = [
  { name: 'Amber Gold', hex: '#f59e0b' },
  { name: 'Sky Cyan', hex: '#38bdf8' },
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Purple Neon', hex: '#a855f7' },
  { name: 'Rose Red', hex: '#f43f5e' },
  { name: 'Indigo Blue', hex: '#6366f1' }
];

const PRESET_ACHIEVEMENTS = [
  { title: 'First Funded Prop Account Secured', category: 'Trading', icon: 'Trophy', color: '#f59e0b', desc: 'Passed evaluation challenge with strict risk compliance & zero drawdown breaches.' },
  { title: 'Iron Mindset (60-Day Discipline Record)', category: 'Mindset', icon: 'ShieldCheck', color: '#10b981', desc: 'Zero revenge trades, zero premature exits for 60 consecutive trading sessions.' },
  { title: 'B.Tech / Quantitative Trading Graduation', category: 'Education', icon: 'GraduationCap', color: '#a855f7', desc: 'Mastered mathematical edge, portfolio statistics, market microstructure, and code modeling.' },
  { title: '10 Consecutive Green Trading Days', category: 'Trading', icon: 'TrendingUp', color: '#38bdf8', desc: 'Executed systematic liquidity sweep setups cleanly without oversized position sizing.' }
];

const CATEGORIES = [
  { id: 'Trading', label: 'Trading & Prop Capital', icon: BarChart3, color: '#38bdf8' },
  { id: 'Education', label: 'Quantitative Study & Degrees', icon: BookOpen, color: '#a855f7' },
  { id: 'Fitness', label: 'Fitness & Physical Health', icon: Heart, color: '#f43f5e' },
  { id: 'Mindset', label: 'Psychology & Discipline', icon: Brain, color: '#10b981' },
  { id: 'Personal', label: 'Personal Freedom & Life', icon: Sun, color: '#f59e0b' }
];

export const AchievementsShowcase: React.FC<AchievementsShowcaseProps> = ({
  achievements,
  onAchievementsUpdated
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAch, setEditingAch] = useState<ProfileAchievement | null>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Trading');
  const [dateAchieved, setDateAchieved] = useState(new Date().toISOString().substring(0, 10));
  const [description, setDescription] = useState('');
  const [badgeColor, setBadgeColor] = useState('#f59e0b');
  const [iconName, setIconName] = useState('Trophy');
  const [isPinned, setIsPinned] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const categoriesFilter = ['all', 'Trading', 'Education', 'Personal', 'Fitness', 'Mindset'];
  const filteredAchievements = selectedCategory === 'all'
    ? achievements
    : achievements.filter(a => a.category === selectedCategory);

  const pinnedAchievements = achievements.filter(a => a.is_pinned === 1);

  const openAddModal = () => {
    setEditingAch(null);
    setTitle('');
    setCategory('Trading');
    setDateAchieved(new Date().toISOString().substring(0, 10));
    setDescription('');
    setBadgeColor('#f59e0b');
    setIconName('Trophy');
    setIsPinned(false);
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const openEditModal = (ach: ProfileAchievement) => {
    setEditingAch(ach);
    setTitle(ach.title);
    setCategory(ach.category);
    setDateAchieved(ach.date_achieved || new Date().toISOString().substring(0, 10));
    setDescription(ach.description || '');
    setBadgeColor(ach.badge_color || '#f59e0b');
    setIconName(ach.icon_name || 'Trophy');
    setIsPinned(Boolean(ach.is_pinned));
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const handleApplyPreset = (preset: typeof PRESET_ACHIEVEMENTS[0]) => {
    setTitle(preset.title);
    setCategory(preset.category);
    setIconName(preset.icon);
    setBadgeColor(preset.color);
    setDescription(preset.desc);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Please enter an achievement title.');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg(null);

      if (editingAch) {
        await window.tradingJournal.profile.updateAchievement(editingAch.id, {
          title: title.trim(),
          category,
          date_achieved: dateAchieved || null,
          description: description.trim() || null,
          badge_color: badgeColor,
          icon_name: iconName,
          is_pinned: isPinned ? 1 : 0
        });
        showToast('🏆 Milestone achievement updated');
      } else {
        await window.tradingJournal.profile.createAchievement({
          title: title.trim(),
          category,
          date_achieved: dateAchieved || null,
          description: description.trim() || null,
          badge_color: badgeColor,
          icon_name: iconName,
          is_pinned: isPinned ? 1 : 0
        });
        showToast('🏆 New Milestone Achievement unlocked!');
      }

      setIsModalOpen(false);
      onAchievementsUpdated();
    } catch (err: any) {
      console.error('Failed to save achievement:', err);
      setErrorMsg(err.message || 'Failed to save achievement');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTogglePin = async (ach: ProfileAchievement) => {
    try {
      const nextPinState = ach.is_pinned === 1 ? 0 : 1;
      await window.tradingJournal.profile.updateAchievement(ach.id, {
        is_pinned: nextPinState
      });
      showToast(nextPinState === 1 ? '📌 Pinned to Hall of Fame' : 'Unpinned from Hall of Fame');
      onAchievementsUpdated();
    } catch (err) {
      console.error('Failed to toggle achievement pin:', err);
    }
  };

  const handleDelete = async (id: string, achTitle: string) => {
    if (!confirm(`Delete achievement "${achTitle}"?`)) return;
    try {
      await window.tradingJournal.profile.deleteAchievement(id);
      showToast('Achievement deleted');
      onAchievementsUpdated();
    } catch (err) {
      console.error('Failed to delete achievement:', err);
    }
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

  const renderIcon = (name: string, size = 20, color = 'inherit') => {
    const item = ICON_MAP[name];
    const IconComp = item ? item.icon : Award;
    return <IconComp size={size} color={color} />;
  };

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
      {/* Toast Feedback Notification */}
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

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.25) 0%, rgba(245, 158, 11, 0.25) 100%)',
              border: '1px solid rgba(234, 179, 8, 0.5)',
              color: '#eab308',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 18px rgba(234, 179, 8, 0.3)'
            }}
          >
            <Trophy size={26} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h2 style={{ fontSize: '22px', fontWeight: 900, margin: 0, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                Achievements & Milestones Trophy Case
              </h2>
              <span
                style={{
                  background: 'rgba(234, 179, 8, 0.15)',
                  color: '#eab308',
                  fontSize: '11px',
                  fontWeight: 800,
                  padding: '3px 10px',
                  borderRadius: '10px',
                  border: '1px solid rgba(234, 179, 8, 0.35)'
                }}
              >
                {achievements.length} Milestones Unlocked
              </span>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
              Commemorating trading discipline records, funded passes, education honors, and career summits
            </p>
          </div>
        </div>

        <button
          className="btn btn-primary"
          onClick={openAddModal}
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
          <span>Add Achievement</span>
        </button>
      </div>

      {/* Pinned Hall of Fame Showcase Cabinet */}
      {selectedCategory === 'all' && pinnedAchievements.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Crown size={18} color="#eab308" />
              <h3 style={{ fontSize: '16px', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
                🏆 Pinned Hall of Fame
              </h3>
              <span
                style={{
                  fontSize: '10.5px',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  background: 'rgba(234, 179, 8, 0.15)',
                  color: '#eab308',
                  border: '1px solid rgba(234, 179, 8, 0.3)'
                }}
              >
                {pinnedAchievements.length} Pinned
              </span>
            </div>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Top career breakthroughs and iron mindset records
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
            {pinnedAchievements.map(ach => {
              const color = ach.badge_color || '#f59e0b';

              return (
                <div
                  key={ach.id}
                  className="profile-interactive-card gold-glow-card"
                  style={{
                    padding: '22px',
                    borderRadius: 'var(--radius-xl)',
                    background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.08) 0%, var(--bg-input) 100%)',
                    border: '1.5px solid rgba(234, 179, 8, 0.5)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px',
                    position: 'relative'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                      <div
                        style={{
                          width: '50px',
                          height: '50px',
                          borderRadius: '16px',
                          background: `linear-gradient(135deg, ${color}28 0%, ${color}10 100%)`,
                          border: `1.5px solid ${color}66`,
                          color: color,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: `0 0 18px ${color}45`,
                          flexShrink: 0
                        }}
                      >
                        {renderIcon(ach.icon_name || 'Trophy', 24, color)}
                      </div>
                      <div>
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 900,
                            padding: '2px 8px',
                            borderRadius: '5px',
                            background: `${color}18`,
                            color: color,
                            border: `1px solid ${color}33`,
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em'
                          }}
                        >
                          {ach.category}
                        </span>
                        <h4 style={{ fontSize: '16px', fontWeight: 900, color: 'var(--text-primary)', margin: '5px 0 0 0', lineHeight: 1.3 }}>
                          {ach.title}
                        </h4>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleTogglePin(ach)}
                      className="btn btn-ghost"
                      style={{ padding: '6px', color: '#eab308' }}
                      title="Unpin from Hall of Fame"
                    >
                      <Star size={18} fill="#eab308" />
                    </button>
                  </div>

                  {ach.description && (
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                      {ach.description}
                    </p>
                  )}

                  {ach.date_achieved && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', color: 'var(--text-muted)' }}>
                      <Calendar size={13} />
                      <span>Unlocked on <strong>{formatDate(ach.date_achieved)}</strong></span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Category Filter Tabs */}
      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '2px', flexWrap: 'wrap' }}>
        {categoriesFilter.map(cat => {
          const isActive = selectedCategory === cat;
          const count = cat === 'all' ? achievements.length : achievements.filter(a => a.category === cat).length;

          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              style={{
                padding: '6px 14px',
                borderRadius: 'var(--radius-md)',
                fontSize: '12px',
                fontWeight: isActive ? 800 : 600,
                cursor: 'pointer',
                border: '1px solid',
                borderColor: isActive ? 'var(--accent-primary)' : 'var(--border-subtle)',
                background: isActive ? 'var(--accent-primary-subtle)' : 'var(--bg-input)',
                color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.15s ease',
                boxShadow: isActive ? '0 0 10px var(--accent-glow)' : 'none'
              }}
            >
              <span>{cat === 'all' ? 'All Trophies' : cat}</span>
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

      {/* Full Achievements Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
        {filteredAchievements.length === 0 ? (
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
            <Trophy size={42} style={{ opacity: 0.35, color: '#eab308' }} />
            <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
              No achievements in this category
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0, maxWidth: '420px' }}>
              Commemorate your funded passes, milestone green streaks, and degree achievements.
            </p>
            <button
              className="btn btn-primary"
              onClick={openAddModal}
              style={{ marginTop: '6px', fontSize: '13px' }}
            >
              <Plus size={15} />
              <span>Add Achievement</span>
            </button>
          </div>
        ) : (
          filteredAchievements.map(ach => {
            const color = ach.badge_color || '#38bdf8';
            const isPinnedItem = ach.is_pinned === 1;

            return (
              <div
                key={ach.id}
                className={`profile-interactive-card ${isPinnedItem ? 'gold-glow-card' : ''}`}
                style={{
                  padding: '20px 22px',
                  borderRadius: 'var(--radius-xl)',
                  background: isPinnedItem ? 'linear-gradient(135deg, rgba(234, 179, 8, 0.05) 0%, var(--bg-input) 100%)' : 'var(--bg-input)',
                  border: '1px solid',
                  borderColor: isPinnedItem ? 'rgba(234, 179, 8, 0.45)' : 'var(--border-subtle)',
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div
                      style={{
                        width: '46px',
                        height: '46px',
                        borderRadius: '14px',
                        background: `${color}18`,
                        border: `1.5px solid ${color}45`,
                        color: color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: `0 0 14px ${color}35`,
                        flexShrink: 0
                      }}
                    >
                      {renderIcon(ach.icon_name || 'Award', 22, color)}
                    </div>
                    <div>
                      <span
                        style={{
                          fontSize: '9.5px',
                          fontWeight: 900,
                          padding: '2px 7px',
                          borderRadius: '5px',
                          background: `${color}18`,
                          color: color,
                          border: `1px solid ${color}33`,
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em'
                        }}
                      >
                        {ach.category}
                      </span>
                      <h4 style={{ fontSize: '15.5px', fontWeight: 800, color: 'var(--text-primary)', margin: '4px 0 0 0', lineHeight: 1.3 }}>
                        {ach.title}
                      </h4>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <button
                      type="button"
                      onClick={() => handleTogglePin(ach)}
                      className="btn btn-ghost"
                      style={{ padding: '4px', color: isPinnedItem ? '#eab308' : 'var(--text-muted)' }}
                      title={isPinnedItem ? 'Unpin' : 'Pin to Hall of Fame'}
                    >
                      <Star size={15} fill={isPinnedItem ? '#eab308' : 'none'} />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(ach)}
                      className="btn btn-ghost"
                      style={{ padding: '4px', color: 'var(--text-secondary)' }}
                      title="Edit"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(ach.id, ach.title)}
                      className="btn btn-ghost"
                      style={{ padding: '4px', color: 'var(--text-muted)' }}
                      title="Delete"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {ach.description && (
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                    {ach.description}
                  </p>
                )}

                {ach.date_achieved && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', color: 'var(--text-muted)' }}>
                    <Calendar size={12} />
                    <span>Achieved {formatDate(ach.date_achieved)}</span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Luxury Add / Edit Achievement Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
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
                    background: `linear-gradient(135deg, ${badgeColor}30 0%, ${badgeColor}15 100%)`,
                    border: `1.5px solid ${badgeColor}66`,
                    color: badgeColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: `0 0 18px ${badgeColor}40`
                  }}
                >
                  {renderIcon(iconName, 24, badgeColor)}
                </div>
                <div>
                  <h2 style={{ fontSize: '20px', fontWeight: 900, margin: 0, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                    {editingAch ? 'Edit Milestone Achievement' : 'Record New Milestone Achievement'}
                  </h2>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '3px 0 0 0' }}>
                    Celebrate career breakthroughs, prop milestones, and iron discipline records
                  </p>
                </div>
              </div>
              <button className="btn btn-ghost" onClick={() => setIsModalOpen(false)} style={{ padding: '8px', borderRadius: '8px' }}>
                <X size={19} />
              </button>
            </div>

            {/* LIVE 3D TROPHY EMBLEM SHOWCASE BOX */}
            <div
              style={{
                padding: '20px',
                borderRadius: 'var(--radius-lg)',
                background: `linear-gradient(135deg, ${badgeColor}12 0%, var(--bg-input) 100%)`,
                border: `1.5px solid ${badgeColor}45`,
                display: 'flex',
                alignItems: 'center',
                gap: '18px',
                boxShadow: `0 6px 20px ${badgeColor}15`,
                position: 'relative'
              }}
            >
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '20px',
                  background: `linear-gradient(135deg, ${badgeColor}35 0%, ${badgeColor}15 100%)`,
                  border: `2px solid ${badgeColor}`,
                  color: badgeColor,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: `0 0 24px ${badgeColor}60`,
                  flexShrink: 0
                }}
              >
                {renderIcon(iconName, 32, badgeColor)}
              </div>

              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 900,
                      padding: '2px 8px',
                      borderRadius: '5px',
                      background: `${badgeColor}22`,
                      color: badgeColor,
                      border: `1px solid ${badgeColor}45`,
                      textTransform: 'uppercase'
                    }}
                  >
                    {category}
                  </span>
                  {isPinned && (
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 900,
                        padding: '2px 8px',
                        borderRadius: '5px',
                        background: 'rgba(234, 179, 8, 0.2)',
                        color: '#eab308',
                        border: '1px solid rgba(234, 179, 8, 0.4)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '3px'
                      }}
                    >
                      <Star size={10} fill="#eab308" />
                      <span>PINNED HALL OF FAME</span>
                    </span>
                  )}
                </div>
                <h3 style={{ fontSize: '17px', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
                  {title.trim() || 'Enter Achievement Title Below...'}
                </h3>
                {description && (
                  <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', margin: '4px 0 0 0', lineHeight: 1.4 }}>
                    {description}
                  </p>
                )}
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

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* 1. Title */}
              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 800, fontSize: '13px' }}>
                  Achievement Title <span style={{ color: 'var(--loss)' }}>*</span>
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Iron Mindset (60-Day Discipline Record)"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  autoFocus
                  style={{ fontSize: '14px', padding: '11px 14px' }}
                />
              </div>

              {/* 2. Presets */}
              {!editingAch && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    ⚡ 1-Click Milestone Presets:
                  </span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {PRESET_ACHIEVEMENTS.map((preset, idx) => (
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
                        <Plus size={12} color="#f59e0b" />
                        <span>{preset.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. Category Selector Grid */}
              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 800, fontSize: '13px' }}>
                  Milestone Category
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {CATEGORIES.map(cat => {
                    const isSelected = category === cat.id;
                    const IconComp = cat.icon;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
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

              {/* 4. Interactive 9-Icon Grid */}
              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 800, fontSize: '13px' }}>
                  Trophy Emblem Icon
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(68px, 1fr))', gap: '8px' }}>
                  {Object.entries(ICON_MAP).map(([key, item]) => {
                    const isSelected = iconName === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setIconName(key)}
                        style={{
                          padding: '10px 6px',
                          borderRadius: '12px',
                          background: isSelected ? `${badgeColor}25` : 'var(--bg-input)',
                          border: '1.5px solid',
                          borderColor: isSelected ? badgeColor : 'var(--border-subtle)',
                          color: isSelected ? badgeColor : 'var(--text-secondary)',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '5px',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          boxShadow: isSelected ? `0 0 14px ${badgeColor}40` : 'none'
                        }}
                      >
                        {renderIcon(key, 22, isSelected ? badgeColor : undefined)}
                        <span style={{ fontSize: '10.5px', fontWeight: isSelected ? 800 : 600 }}>
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5. Vibrant Badge Accent Colors */}
              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 800, fontSize: '13px' }}>
                  Badge Accent Glow
                </label>
                <div style={{ display: 'flex', gap: '14px', alignItems: 'center', paddingTop: '2px' }}>
                  {COLOR_OPTIONS.map(c => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setBadgeColor(c.hex)}
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        background: c.hex,
                        border: badgeColor === c.hex ? '2.5px solid #ffffff' : '1px solid var(--border-subtle)',
                        boxShadow: badgeColor === c.hex ? `0 0 16px ${c.hex}` : 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#ffffff',
                        transition: 'transform 0.15s ease',
                        transform: badgeColor === c.hex ? 'scale(1.15)' : 'scale(1)'
                      }}
                      title={c.name}
                    >
                      {badgeColor === c.hex && <Check size={18} strokeWidth={3.5} />}
                    </button>
                  ))}
                </div>
              </div>

              {/* 6. Date & Pin to Hall of Fame Toggle Card */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', alignItems: 'center' }}>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800, fontSize: '12.5px' }}>
                    Date Achieved / Unlocked
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    value={dateAchieved}
                    onChange={(e) => setDateAchieved(e.target.value)}
                    style={{ padding: '9px 12px' }}
                  />
                </div>

                {/* Hall of Fame Switch Card */}
                <div
                  onClick={() => setIsPinned(!isPinned)}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-lg)',
                    background: isPinned ? 'rgba(234, 179, 8, 0.16)' : 'var(--bg-input)',
                    border: '1.5px solid',
                    borderColor: isPinned ? '#eab308' : 'var(--border-subtle)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: '22px',
                    boxShadow: isPinned ? '0 0 14px rgba(234, 179, 8, 0.3)' : 'none',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Star size={18} color="#eab308" fill={isPinned ? '#eab308' : 'none'} />
                    <span style={{ fontSize: '12.5px', fontWeight: 800, color: isPinned ? '#eab308' : 'var(--text-primary)' }}>
                      Pin to Hall of Fame
                    </span>
                  </div>
                  <div
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '6px',
                      background: isPinned ? '#eab308' : 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#000000'
                    }}
                  >
                    {isPinned && <Check size={14} strokeWidth={3} />}
                  </div>
                </div>
              </div>

              {/* 7. Key Lessons / Breakthrough Description */}
              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 800, fontSize: '12.5px' }}>
                  Breakthrough Notes & Key Rules (Optional)
                </label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="What was the key discipline rule or mathematical insight that unlocked this milestone?"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  style={{ padding: '10px 12px', lineHeight: 1.4 }}
                />
              </div>

              {/* Modal Footer */}
              <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', paddingTop: '12px', borderTop: '1px solid var(--border-subtle)' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsModalOpen(false)}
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
                  <span>{isSubmitting ? 'Saving...' : editingAch ? 'Update Milestone' : 'Unlock & Save Achievement'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
