import { getDatabase } from '../connection';

export interface UserProfile {
  id: string;
  name: string;
  age: number | null;
  birth_date: string | null;
  education: string | null;
  bio: string | null;
  philosophy: string | null;
  avatar_url: string | null;
  updated_at?: string;
}

export interface ProfileAchievement {
  id: string;
  title: string;
  category: string;
  date_achieved: string | null;
  description: string | null;
  badge_color: string;
  icon_name: string;
  is_pinned: number;
  created_at?: string;
}

export interface ProfileGoal {
  id: string;
  title: string;
  description: string | null;
  tier: 'lifetime' | 'yearly' | 'monthly' | 'daily';
  year: number | null;
  month: number | null;
  target_date: string | null;
  progress: number;
  status: 'active' | 'completed' | 'archived';
  category: string;
  created_at?: string;
  updated_at?: string;
}

export interface ProfileHabit {
  id: string;
  title: string;
  category: string;
  frequency: string;
  streak_count: number;
  best_streak: number;
  is_active: number;
  sort_order: number;
  created_at?: string;
  // Computed fields
  completed_dates?: string[];
  is_completed_today?: boolean;
}

export interface HabitLog {
  id: string;
  habit_id: string;
  date: string;
  completed: number;
  created_at?: string;
}

export class ProfileRepository {
  // === USER PROFILE DETAILS ===
  static getProfile(): UserProfile {
    const db = getDatabase();
    let row = db.prepare('SELECT * FROM user_profile_details LIMIT 1').get() as UserProfile | undefined;
    if (!row) {
      const defaultProfile: UserProfile = {
        id: 'sid_profile',
        name: 'Sid',
        age: 23,
        birth_date: '2003-05-14',
        education: 'B.Tech / Quantitative Trading & Computer Science',
        bio: 'Disciplined prop & personal trader dedicated to systematic execution, risk mastery, and relentless self-improvement.',
        philosophy: "Giving up is not in the blood sir, it's not in the blood 🕊️",
        avatar_url: null
      };
      db.prepare(`
        INSERT OR IGNORE INTO user_profile_details (id, name, age, birth_date, education, bio, philosophy, avatar_url)
        VALUES (@id, @name, @age, @birth_date, @education, @bio, @philosophy, @avatar_url)
      `).run(defaultProfile);
      return defaultProfile;
    }
    return row;
  }

  static updateProfile(data: Partial<UserProfile>): UserProfile {
    const db = getDatabase();
    const current = this.getProfile();
    const updated: UserProfile = {
      id: current.id,
      name: data.name !== undefined ? data.name : current.name,
      age: data.age !== undefined ? data.age : current.age,
      birth_date: data.birth_date !== undefined ? data.birth_date : current.birth_date,
      education: data.education !== undefined ? data.education : current.education,
      bio: data.bio !== undefined ? data.bio : current.bio,
      philosophy: data.philosophy !== undefined ? data.philosophy : current.philosophy,
      avatar_url: data.avatar_url !== undefined ? data.avatar_url : current.avatar_url,
    };

    db.prepare(`
      UPDATE user_profile_details
      SET name = @name, age = @age, birth_date = @birth_date, education = @education,
          bio = @bio, philosophy = @philosophy, avatar_url = @avatar_url,
          updated_at = datetime('now')
      WHERE id = @id
    `).run(updated);

    return updated;
  }

  // === ACHIEVEMENTS ===
  static getAchievements(): ProfileAchievement[] {
    const db = getDatabase();
    return db.prepare('SELECT * FROM profile_achievements ORDER BY is_pinned DESC, date_achieved DESC, created_at DESC').all() as ProfileAchievement[];
  }

  static createAchievement(data: Partial<ProfileAchievement>): ProfileAchievement {
    const db = getDatabase();
    const id = `ach_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const achievement: ProfileAchievement = {
      id,
      title: data.title || 'New Achievement',
      category: data.category || 'Trading',
      date_achieved: data.date_achieved || new Date().toISOString().substring(0, 10),
      description: data.description || null,
      badge_color: data.badge_color || '#38bdf8',
      icon_name: data.icon_name || 'Award',
      is_pinned: data.is_pinned !== undefined ? data.is_pinned : 0
    };

    db.prepare(`
      INSERT INTO profile_achievements (id, title, category, date_achieved, description, badge_color, icon_name, is_pinned)
      VALUES (@id, @title, @category, @date_achieved, @description, @badge_color, @icon_name, @is_pinned)
    `).run(achievement);

    return achievement;
  }

  static updateAchievement(id: string, data: Partial<ProfileAchievement>): ProfileAchievement | null {
    const db = getDatabase();
    const existing = db.prepare('SELECT * FROM profile_achievements WHERE id = ?').get(id) as ProfileAchievement | undefined;
    if (!existing) return null;

    const updated = {
      ...existing,
      ...data,
      id
    };

    db.prepare(`
      UPDATE profile_achievements
      SET title = @title, category = @category, date_achieved = @date_achieved,
          description = @description, badge_color = @badge_color, icon_name = @icon_name,
          is_pinned = @is_pinned
      WHERE id = @id
    `).run(updated);

    return updated;
  }

  static deleteAchievement(id: string): boolean {
    const db = getDatabase();
    const result = db.prepare('DELETE FROM profile_achievements WHERE id = ?').run(id);
    return result.changes > 0;
  }

  // === GOALS ===
  static getGoals(tier?: string): ProfileGoal[] {
    const db = getDatabase();
    if (tier) {
      return db.prepare('SELECT * FROM profile_goals WHERE tier = ? ORDER BY progress ASC, created_at DESC').all(tier) as ProfileGoal[];
    }
    return db.prepare('SELECT * FROM profile_goals ORDER BY tier ASC, progress ASC, created_at DESC').all() as ProfileGoal[];
  }

  static createGoal(data: Partial<ProfileGoal>): ProfileGoal {
    const db = getDatabase();
    const id = `goal_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const goal: ProfileGoal = {
      id,
      title: data.title || 'New Goal',
      description: data.description || null,
      tier: (data.tier as any) || 'yearly',
      year: data.year !== undefined ? data.year : (data.tier === 'yearly' || data.tier === 'monthly' ? new Date().getFullYear() : null),
      month: data.month !== undefined ? data.month : (data.tier === 'monthly' ? new Date().getMonth() + 1 : null),
      target_date: data.target_date || null,
      progress: Math.min(100, Math.max(0, data.progress !== undefined ? data.progress : 0)),
      status: (data.status as any) || 'active',
      category: data.category || 'Trading'
    };

    db.prepare(`
      INSERT INTO profile_goals (id, title, description, tier, year, month, target_date, progress, status, category)
      VALUES (@id, @title, @description, @tier, @year, @month, @target_date, @progress, @status, @category)
    `).run(goal);

    return goal;
  }

  static updateGoal(id: string, data: Partial<ProfileGoal>): ProfileGoal | null {
    const db = getDatabase();
    const existing = db.prepare('SELECT * FROM profile_goals WHERE id = ?').get(id) as ProfileGoal | undefined;
    if (!existing) return null;

    const progress = data.progress !== undefined ? Math.min(100, Math.max(0, data.progress)) : existing.progress;
    let status = data.status || existing.status;
    if (progress >= 100 && status === 'active') {
      status = 'completed';
    }

    const updated: ProfileGoal = {
      ...existing,
      ...data,
      progress,
      status,
      id
    };

    db.prepare(`
      UPDATE profile_goals
      SET title = @title, description = @description, tier = @tier, year = @year,
          month = @month, target_date = @target_date, progress = @progress,
          status = @status, category = @category, updated_at = datetime('now')
      WHERE id = @id
    `).run(updated);

    return updated;
  }

  static deleteGoal(id: string): boolean {
    const db = getDatabase();
    const result = db.prepare('DELETE FROM profile_goals WHERE id = ?').run(id);
    return result.changes > 0;
  }

  // === HABITS & HABIT TRACKING ===
  static getHabits(daysWindow: number = 30): ProfileHabit[] {
    const db = getDatabase();
    const habits = db.prepare('SELECT * FROM profile_habits WHERE is_active = 1 ORDER BY sort_order ASC, created_at ASC').all() as ProfileHabit[];
    
    // Calculate startDate for logs query
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysWindow);
    const startDateStr = startDate.toISOString().substring(0, 10);
    const todayStr = new Date().toISOString().substring(0, 10);

    const logs = db.prepare(`
      SELECT habit_id, date 
      FROM habit_logs 
      WHERE date >= ? AND completed = 1
    `).all(startDateStr) as { habit_id: string; date: string }[];

    // Map logs to habits
    const habitMap = new Map<string, string[]>();
    for (const log of logs) {
      if (!habitMap.has(log.habit_id)) {
        habitMap.set(log.habit_id, []);
      }
      habitMap.get(log.habit_id)!.push(log.date);
    }

    return habits.map(h => {
      const dates = habitMap.get(h.id) || [];
      return {
        ...h,
        completed_dates: dates,
        is_completed_today: dates.includes(todayStr)
      };
    });
  }

  static createHabit(data: Partial<ProfileHabit>): ProfileHabit {
    const db = getDatabase();
    const id = `habit_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const count = (db.prepare('SELECT COUNT(*) as c FROM profile_habits').get() as { c: number }).c;
    
    const habit: ProfileHabit = {
      id,
      title: data.title || 'New Habit',
      category: data.category || 'Trading',
      frequency: data.frequency || 'daily',
      streak_count: 0,
      best_streak: 0,
      is_active: 1,
      sort_order: count + 1
    };

    db.prepare(`
      INSERT INTO profile_habits (id, title, category, frequency, streak_count, best_streak, is_active, sort_order)
      VALUES (@id, @title, @category, @frequency, @streak_count, @best_streak, @is_active, @sort_order)
    `).run(habit);

    habit.completed_dates = [];
    habit.is_completed_today = false;
    return habit;
  }

  static updateHabit(id: string, data: Partial<ProfileHabit>): ProfileHabit | null {
    const db = getDatabase();
    const existing = db.prepare('SELECT * FROM profile_habits WHERE id = ?').get(id) as ProfileHabit | undefined;
    if (!existing) return null;

    const updated = {
      ...existing,
      ...data,
      id
    };

    db.prepare(`
      UPDATE profile_habits
      SET title = @title, category = @category, frequency = @frequency,
          streak_count = @streak_count, best_streak = @best_streak,
          is_active = @is_active, sort_order = @sort_order
      WHERE id = @id
    `).run(updated);

    return updated;
  }

  static deleteHabit(id: string): boolean {
    const db = getDatabase();
    const result = db.prepare('DELETE FROM profile_habits WHERE id = ?').run(id);
    return result.changes > 0;
  }

  static toggleHabitDate(habitId: string, date: string): { completed: boolean; streak: number; bestStreak: number } {
    const db = getDatabase();
    const existing = db.prepare('SELECT * FROM habit_logs WHERE habit_id = ? AND date = ?').get(habitId, date) as HabitLog | undefined;
    
    let isCompleted = false;
    if (existing) {
      db.prepare('DELETE FROM habit_logs WHERE habit_id = ? AND date = ?').run(habitId, date);
      isCompleted = false;
    } else {
      const logId = `hl_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      db.prepare('INSERT INTO habit_logs (id, habit_id, date, completed) VALUES (?, ?, ?, 1)').run(logId, habitId, date);
      isCompleted = true;
    }

    // Recalculate streak
    const logs = db.prepare('SELECT date FROM habit_logs WHERE habit_id = ? AND completed = 1 ORDER BY date DESC').all(habitId) as { date: string }[];
    const dateSet = new Set(logs.map(l => l.date));

    // Calculate current streak from today or yesterday
    let currentStreak = 0;
    let checkDate = new Date();
    const todayStr = checkDate.toISOString().substring(0, 10);
    
    if (!dateSet.has(todayStr)) {
      // Check if completed yesterday
      checkDate.setDate(checkDate.getDate() - 1);
      const yesterdayStr = checkDate.toISOString().substring(0, 10);
      if (dateSet.has(yesterdayStr)) {
        currentStreak = 1;
        checkDate.setDate(checkDate.getDate() - 1);
      }
    } else {
      currentStreak = 1;
      checkDate.setDate(checkDate.getDate() - 1);
    }

    if (currentStreak > 0) {
      while (true) {
        const dStr = checkDate.toISOString().substring(0, 10);
        if (dateSet.has(dStr)) {
          currentStreak++;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          break;
        }
      }
    }

    const habit = db.prepare('SELECT best_streak FROM profile_habits WHERE id = ?').get(habitId) as { best_streak: number } | undefined;
    const bestStreak = Math.max(habit?.best_streak || 0, currentStreak);

    db.prepare(`
      UPDATE profile_habits
      SET streak_count = ?, best_streak = ?
      WHERE id = ?
    `).run(currentStreak, bestStreak, habitId);

    return {
      completed: isCompleted,
      streak: currentStreak,
      bestStreak
    };
  }
}
