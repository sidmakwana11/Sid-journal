import React, { useState, useEffect, useRef } from 'react';
import { 
  User, 
  GraduationCap, 
  Award, 
  Target, 
  Activity, 
  Edit3, 
  Flame, 
  Calendar, 
  CheckCircle2, 
  Sparkles, 
  RefreshCw,
  Quote,
  ShieldCheck,
  Zap,
  TrendingUp,
  Clock,
  Compass,
  Layers,
  Star,
  ChevronRight,
  BookOpen
} from 'lucide-react';
import { ProfileData, ProfileHabit, ProfileGoal, ProfileAchievement } from '../types';
import { HabitTrackerCard } from '../components/profile/HabitTrackerCard';
import { GoalsManager } from '../components/profile/GoalsManager';
import { AchievementsShowcase } from '../components/profile/AchievementsShowcase';
import { EditProfileModal } from '../components/profile/EditProfileModal';

export const ProfilePage: React.FC = () => {
  const [profile, setProfile] = useState<ProfileData>({
    name: 'Sid',
    age: 23,
    education: 'B.Tech / Quantitative Trading & Computer Science',
    bio: 'Quantitative FX & Commodities Prop Trader focused on systematic liquidity sweeps, risk-to-reward asymmetry, and iron discipline.',
    philosophy: "Giving up is not in the blood sir, it's not in the blood 🕊️"
  });

  const [habits, setHabits] = useState<ProfileHabit[]>([]);
  const [goals, setGoals] = useState<ProfileGoal[]>([]);
  const [achievements, setAchievements] = useState<ProfileAchievement[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState<boolean>(false);
  const [activeSection, setActiveSection] = useState<'all' | 'habits' | 'goals' | 'achievements'>('all');

  const habitsRef = useRef<HTMLDivElement>(null);
  const goalsRef = useRef<HTMLDivElement>(null);
  const achievementsRef = useRef<HTMLDivElement>(null);

  const loadAllData = async () => {
    try {
      setIsLoading(true);
      const [profData, habitsData, goalsData, achData] = await Promise.all([
        window.tradingJournal.profile.getProfile(),
        window.tradingJournal.profile.getHabits(30),
        window.tradingJournal.profile.getGoals(),
        window.tradingJournal.profile.getAchievements()
      ]);

      if (profData) setProfile(profData);
      if (habitsData) setHabits(habitsData);
      if (goalsData) setGoals(goalsData);
      if (achData) setAchievements(achData);
    } catch (err) {
      console.error('Failed to load profile data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // Quick statistics
  const completedHabitsToday = habits.filter(h => h.is_completed_today).length;
  const habitCompletionRate = habits.length > 0 ? Math.round((completedHabitsToday / habits.length) * 100) : 0;
  const bestHabitStreak = habits.reduce((max, h) => Math.max(max, h.streak_count || 0), 0);
  const completedGoalsCount = goals.filter(g => g.status === 'completed' || g.progress >= 100).length;
  const goalCompletionRate = goals.length > 0 ? Math.round((completedGoalsCount / goals.length) * 100) : 0;
  const pinnedAchievementsCount = achievements.filter(a => a.is_pinned === 1).length;

  const scrollToSection = (section: 'habits' | 'goals' | 'achievements') => {
    setActiveSection(section);
    if (section === 'habits') habitsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (section === 'goals') goalsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (section === 'achievements') achievementsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div
      className="page-body"
      style={{
        flex: 1,
        height: '100%',
        overflowY: 'auto',
        padding: '24px 32px 80px 32px',
        scrollBehavior: 'smooth'
      }}
    >
      <div
        style={{
          maxWidth: '1440px',
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
          width: '100%',
          animation: 'fadeIn 0.22s ease-out'
        }}
      >
        {/* Top Hero Banner: Profile Bio & Quick Stats */}
        <div
          className="card"
          style={{
            position: 'relative',
            padding: '30px 34px',
            borderRadius: 'var(--radius-xl)',
            background: 'linear-gradient(135deg, var(--bg-card) 0%, var(--bg-card-alt) 100%)',
            border: '1px solid var(--border-card)',
            boxShadow: 'var(--shadow-lg)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            gap: '22px'
          }}
        >
          {/* Animated Ambient Top Glow Meshes */}
          <div
            style={{
              position: 'absolute',
              top: '-70px',
              right: '-60px',
              width: '320px',
              height: '320px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, var(--accent-glow) 0%, transparent 70%)',
              pointerEvents: 'none',
              animation: 'auroraMesh 14s infinite alternate ease-in-out'
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: '-80px',
              left: '20%',
              width: '240px',
              height: '240px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(168, 85, 247, 0.14) 0%, transparent 70%)',
              pointerEvents: 'none'
            }}
          />

          {/* Profile Identity Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '20px',
              zIndex: 1
            }}
          >
            {/* Avatar and Identity */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <div style={{ position: 'relative' }}>
                <div
                  className="avatar-halo-ring"
                  style={{
                    width: '80px',
                    height: '80px',
                    borderRadius: '24px',
                    background: 'linear-gradient(135deg, var(--accent-primary) 0%, #a855f7 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff',
                    fontSize: '34px',
                    fontWeight: 900,
                    border: '2px solid rgba(255, 255, 255, 0.35)',
                    flexShrink: 0,
                    cursor: 'pointer'
                  }}
                  onClick={() => setIsEditProfileOpen(true)}
                  title="Click to edit profile"
                >
                  {profile.name ? profile.name.charAt(0).toUpperCase() : 'S'}
                </div>

                {/* Online / Active Beacon Dot */}
                <div
                  style={{
                    position: 'absolute',
                    bottom: '-2px',
                    right: '-2px',
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    background: '#10b981',
                    border: '3px solid var(--bg-card)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                  title="Active Session"
                >
                  <div className="online-beacon-dot" style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ffffff' }} />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <h1 style={{ fontSize: '26px', fontWeight: 900, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
                    {profile.name || "Sid"}'s Performance Profile
                  </h1>
                  
                  {profile.age !== null && profile.age !== undefined && (
                    <span
                      style={{
                        background: 'rgba(56, 189, 248, 0.15)',
                        color: 'var(--accent-primary)',
                        fontSize: '11px',
                        fontWeight: 800,
                        padding: '3px 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--border-color)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <Calendar size={11} />
                      <span>{profile.age} Years Old</span>
                    </span>
                  )}

                  <span
                    style={{
                      background: 'rgba(16, 185, 129, 0.15)',
                      color: 'var(--profit)',
                      fontSize: '11px',
                      fontWeight: 800,
                      padding: '3px 10px',
                      borderRadius: '8px',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <ShieldCheck size={13} />
                    <span>Disciplined Prop & Personal Trader</span>
                  </span>

                  <span
                    style={{
                      background: 'rgba(168, 85, 247, 0.15)',
                      color: '#c084fc',
                      fontSize: '11px',
                      fontWeight: 800,
                      padding: '3px 10px',
                      borderRadius: '8px',
                      border: '1px solid rgba(168, 85, 247, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <Zap size={12} />
                    <span>Level 5 Execution Master</span>
                  </span>
                </div>

                {/* Education Pill */}
                {profile.education && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 600 }}>
                    <GraduationCap size={15} color="#a855f7" />
                    <span>{profile.education}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button
                className="btn btn-secondary"
                onClick={loadAllData}
                title="Refresh Profile Data"
                style={{ padding: '9px 13px', borderRadius: 'var(--radius-md)' }}
              >
                <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
              </button>
              <button
                className="btn btn-primary"
                onClick={() => setIsEditProfileOpen(true)}
                style={{
                  padding: '9px 18px',
                  fontSize: '13px',
                  fontWeight: 700,
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 16px var(--accent-glow)'
                }}
              >
                <Edit3 size={15} />
                <span>Edit Profile</span>
              </button>
            </div>
          </div>

          {/* Bio & Core Philosophy Showcase */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '14px', zIndex: 1 }}>
            {/* Bio Box */}
            {profile.bio && (
              <div
                style={{
                  padding: '16px 20px',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-lg)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}
              >
                <span style={{ fontSize: '10.5px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.06em' }}>
                  Execution Focus & Background
                </span>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.55, margin: 0 }}>
                  {profile.bio}
                </p>
              </div>
            )}

            {/* Core Philosophy Banner */}
            {profile.philosophy && (
              <div
                style={{
                  padding: '16px 20px',
                  background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.12) 0%, rgba(168, 85, 247, 0.1) 100%)',
                  border: '1px solid var(--border-hover)',
                  borderRadius: 'var(--radius-lg)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  justifyContent: 'center',
                  boxShadow: '0 4px 14px rgba(56, 189, 248, 0.06)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Quote size={13} color="var(--accent-primary)" />
                  <span style={{ fontSize: '10.5px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--accent-primary)', letterSpacing: '0.06em' }}>
                    Sid's Core Philosophy & Mindset
                  </span>
                </div>
                <blockquote
                  style={{
                    fontSize: '14px',
                    fontWeight: 800,
                    fontStyle: 'italic',
                    color: 'var(--text-primary)',
                    margin: 0,
                    lineHeight: 1.45
                  }}
                >
                  "{profile.philosophy}"
                </blockquote>
              </div>
            )}
          </div>

          {/* 4 Interactive Live Stat KPI Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '12px',
              paddingTop: '6px',
              borderTop: '1px solid var(--border-subtle)',
              zIndex: 1
            }}
          >
            {/* 1. Daily Habits Done */}
            <div
              onClick={() => scrollToSection('habits')}
              className="profile-interactive-card"
              style={{
                padding: '14px 16px',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                cursor: 'pointer'
              }}
              title="Click to jump to Daily Habit Tracker"
            >
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: 'rgba(56, 189, 248, 0.18)',
                  color: 'var(--accent-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 12px var(--accent-glow)'
                }}
              >
                <Activity size={18} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                  <span style={{ fontSize: '18px', fontWeight: 900, color: 'var(--text-primary)' }}>
                    {completedHabitsToday} / {habits.length}
                  </span>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--accent-primary)' }}>
                    ({habitCompletionRate}%)
                  </span>
                </div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Today's Habits Completed
                </span>
              </div>
              <ChevronRight size={14} color="var(--text-muted)" />
            </div>

            {/* 2. Habit Best Streak */}
            <div
              onClick={() => scrollToSection('habits')}
              className="profile-interactive-card"
              style={{
                padding: '14px 16px',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                cursor: 'pointer'
              }}
              title="Click to view Habit Streaks"
            >
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: 'rgba(245, 158, 11, 0.18)',
                  color: '#f59e0b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 12px rgba(245, 158, 11, 0.25)'
                }}
              >
                <Flame size={18} className="flame-icon-animated" />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '18px', fontWeight: 900, color: '#f59e0b' }}>
                  {bestHabitStreak} Days
                </div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Best Discipline Streak
                </span>
              </div>
              <ChevronRight size={14} color="var(--text-muted)" />
            </div>

            {/* 3. Goals Tracked */}
            <div
              onClick={() => scrollToSection('goals')}
              className="profile-interactive-card"
              style={{
                padding: '14px 16px',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                cursor: 'pointer'
              }}
              title="Click to jump to Goals Matrix"
            >
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: 'rgba(168, 85, 247, 0.18)',
                  color: '#a855f7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 12px rgba(168, 85, 247, 0.25)'
                }}
              >
                <Target size={18} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                  <span style={{ fontSize: '18px', fontWeight: 900, color: 'var(--text-primary)' }}>
                    {completedGoalsCount} / {goals.length}
                  </span>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#a855f7' }}>
                    ({goalCompletionRate}%)
                  </span>
                </div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Goals Completed
                </span>
              </div>
              <ChevronRight size={14} color="var(--text-muted)" />
            </div>

            {/* 4. Achievements Showcase */}
            <div
              onClick={() => scrollToSection('achievements')}
              className="profile-interactive-card"
              style={{
                padding: '14px 16px',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                cursor: 'pointer'
              }}
              title="Click to jump to Achievements Case"
            >
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: 'rgba(234, 179, 8, 0.18)',
                  color: '#eab308',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 12px rgba(234, 179, 8, 0.25)'
                }}
              >
                <Award size={18} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                  <span style={{ fontSize: '18px', fontWeight: 900, color: '#eab308' }}>
                    {achievements.length} Badges
                  </span>
                  {pinnedAchievementsCount > 0 && (
                    <span style={{ fontSize: '10.5px', fontWeight: 800, color: '#f59e0b' }}>
                      ({pinnedAchievementsCount} 📌)
                    </span>
                  )}
                </div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Trophies & Milestones
                </span>
              </div>
              <ChevronRight size={14} color="var(--text-muted)" />
            </div>
          </div>
        </div>

        {/* Section Filter Pills */}
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
          {[
            { id: 'all', label: '✨ All Sections', count: null },
            { id: 'habits', label: '🔥 Daily Habit Tracker', count: `${completedHabitsToday}/${habits.length}` },
            { id: 'goals', label: '🎯 Goals & Milestones Matrix', count: `${completedGoalsCount}/${goals.length}` },
            { id: 'achievements', label: '🏆 Achievements Showcase', count: `${achievements.length}` }
          ].map(tab => {
            const isActive = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSection(tab.id as any)}
                style={{
                  padding: '7px 16px',
                  borderRadius: 'var(--radius-lg)',
                  fontSize: '12.5px',
                  fontWeight: isActive ? 800 : 600,
                  cursor: 'pointer',
                  border: '1px solid',
                  borderColor: isActive ? 'var(--accent-primary)' : 'var(--border-subtle)',
                  background: isActive ? 'var(--accent-primary-subtle)' : 'var(--bg-card)',
                  color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  transition: 'all 0.15s ease',
                  boxShadow: isActive ? '0 0 12px var(--accent-glow)' : 'none'
                }}
              >
                <span>{tab.label}</span>
                {tab.count && (
                  <span
                    style={{
                      fontSize: '10.5px',
                      padding: '1px 6px',
                      borderRadius: '6px',
                      background: isActive ? 'rgba(0, 0, 0, 0.2)' : 'var(--bg-input)',
                      opacity: 0.85
                    }}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Section 1: Habit Tracker */}
        {(activeSection === 'all' || activeSection === 'habits') && (
          <div ref={habitsRef}>
            <HabitTrackerCard
              habits={habits}
              onHabitsUpdated={loadAllData}
            />
          </div>
        )}

        {/* Section 2: Goals & Milestones Matrix */}
        {(activeSection === 'all' || activeSection === 'goals') && (
          <div ref={goalsRef}>
            <GoalsManager
              goals={goals}
              onGoalsUpdated={loadAllData}
            />
          </div>
        )}

        {/* Section 3: Achievements Showcase */}
        {(activeSection === 'all' || activeSection === 'achievements') && (
          <div ref={achievementsRef}>
            <AchievementsShowcase
              achievements={achievements}
              onAchievementsUpdated={loadAllData}
            />
          </div>
        )}
      </div>

      {/* Edit Profile Modal */}
      {isEditProfileOpen && (
        <EditProfileModal
          isOpen={isEditProfileOpen}
          onClose={() => setIsEditProfileOpen(false)}
          profile={profile}
          onProfileUpdated={loadAllData}
        />
      )}
    </div>
  );
};
