import type {
  DayKey,
  DayProgressSummary,
  HabitDefinition,
  HabitXStore,
  HistoryMap,
  ThemeMode,
} from '../types/habitx.ts';
import { DAY_ORDER, addDays, getDayKey, getTodayISO } from './date.ts';

export const STORE_STORAGE_KEY = 'habitx_flagship_store_v1';
export const THEME_STORAGE_KEY = 'habitx_flagship_theme_v1';

const WEEKDAYS_ONLY: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri'];

export function createSampleHabits(todayStr: string): HabitDefinition[] {
  return [
    {
      id: 'habit_meditation',
      title: 'Mindful Meditation',
      subtitle: '15 min',
      icon: 'sparkles',
      mode: 'binary',
      target: 1,
      timeOfDay: 'morning',
      scheduledDays: [...DAY_ORDER],
      createdAt: addDays(todayStr, -90),
    },
    {
      id: 'habit_stretch',
      title: 'Stretch & Movement',
      subtitle: '20 min',
      icon: 'dumbbell',
      mode: 'binary',
      target: 1,
      timeOfDay: 'morning',
      scheduledDays: [...DAY_ORDER],
      createdAt: addDays(todayStr, -90),
    },
    {
      id: 'habit_hydration',
      title: 'Hydration',
      subtitle: 'Daily intake',
      icon: 'droplets',
      mode: 'counter',
      target: 8,
      unit: 'glasses',
      timeOfDay: 'morning',
      scheduledDays: [...DAY_ORDER],
      createdAt: addDays(todayStr, -90),
    },
    {
      id: 'habit_read',
      title: 'Read 10 Pages',
      subtitle: 'Deep focus',
      icon: 'book',
      mode: 'binary',
      target: 1,
      timeOfDay: 'evening',
      scheduledDays: [...DAY_ORDER],
      createdAt: addDays(todayStr, -90),
    },
    {
      id: 'habit_shutdown',
      title: 'Evening Wind-Down',
      subtitle: 'Screen-free 30 min',
      icon: 'moon',
      mode: 'binary',
      target: 1,
      timeOfDay: 'evening',
      scheduledDays: [...WEEKDAYS_ONLY, 'sun'],
      createdAt: addDays(todayStr, -90),
    },
  ];
}

export function createInitialSeedStore(todayOverride?: string): HabitXStore {
  const todayStr = todayOverride || getTodayISO();
  const habits = createSampleHabits(todayStr);
  const history: HistoryMap = {};

  // Seed 90 days of realistic momentum history + continuous 14-day streak ending yesterday
  for (let offset = -89; offset < 0; offset++) {
    const dateStr = addDays(todayStr, offset);
    const dayKey = getDayKey(dateStr);
    const counts: Record<string, number> = {};

    const inCurrentStreak = offset >= -14;
    const deterministicScore = Math.abs((offset * 37 + dateStr.charCodeAt(8)) % 10);

    habits.forEach((h, idx) => {
      if (!h.scheduledDays.includes(dayKey)) return;
      if (inCurrentStreak) {
        counts[h.id] = h.target;
      } else if (deterministicScore >= 3 + (idx % 3)) {
        counts[h.id] = h.target;
      } else if (h.mode === 'counter' && deterministicScore >= 2) {
        counts[h.id] = Math.max(2, h.target - 3);
      }
    });

    history[dateStr] = { counts };
  }

  // Today starts partially progressed so Command Center immediately showcases both states
  history[todayStr] = {
    counts: {
      habit_meditation: 1,
      habit_stretch: 1,
      habit_hydration: 6,
    },
  };

  return { habits, history };
}

export function readStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  } catch {
    return 'dark';
  }
}

export function writeStoredTheme(theme: ThemeMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignore storage errors
  }
}

export function readHabitXStore(): HabitXStore {
  if (typeof window === 'undefined') {
    return createInitialSeedStore();
  }
  try {
    const raw = window.localStorage.getItem(STORE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<HabitXStore>;
      if (Array.isArray(parsed.habits) && parsed.history && typeof parsed.history === 'object') {
        return {
          habits: parsed.habits,
          history: parsed.history,
        };
      }
    }
  } catch {
    // fallback to seed
  }
  const initial = createInitialSeedStore();
  writeHabitXStore(initial);
  return initial;
}

export function writeHabitXStore(store: HabitXStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORE_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage errors
  }
}

export function getScheduledHabitsForDate(habits: HabitDefinition[], dateStr: string): HabitDefinition[] {
  const dayKey = getDayKey(dateStr);
  return habits.filter((h) => h.scheduledDays.includes(dayKey));
}

export function getHabitCountForDate(history: HistoryMap, dateStr: string, habitId: string): number {
  return history[dateStr]?.counts?.[habitId] ?? 0;
}

export function isHabitCompleteForDate(history: HistoryMap, dateStr: string, habit: HabitDefinition): boolean {
  const count = getHabitCountForDate(history, dateStr, habit.id);
  return count >= habit.target;
}

export function calculateDayProgress(store: HabitXStore, dateStr: string): DayProgressSummary {
  const scheduled = getScheduledHabitsForDate(store.habits, dateStr);
  const totalCount = scheduled.length;
  if (totalCount === 0) {
    return { dateStr, completedCount: 0, totalCount: 0, percentage: 0 };
  }
  const completedCount = scheduled.filter((h) => isHabitCompleteForDate(store.history, dateStr, h)).length;
  const percentage = Math.round((completedCount / totalCount) * 100);
  return { dateStr, completedCount, totalCount, percentage };
}

export function calculateGlobalStreak(
  store: HabitXStore,
  todayOverride?: string
): { currentStreak: number; longestStreak: number } {
  const todayStr = todayOverride || getTodayISO();
  let running = 0;
  let longest = 0;

  for (let offset = -180; offset <= 0; offset++) {
    const dateStr = addDays(todayStr, offset);
    const prog = calculateDayProgress(store, dateStr);
    if (prog.totalCount === 0) continue;

    if (prog.percentage >= 80) {
      running++;
      if (running > longest) longest = running;
    } else if (offset < 0) {
      running = 0;
    }
  }

  return { currentStreak: running, longestStreak: longest };
}

export function calculateHabitStreak(
  store: HabitXStore,
  habit: HabitDefinition,
  todayOverride?: string
): number {
  const todayStr = todayOverride || getTodayISO();
  let streak = 0;

  for (let offset = 0; offset >= -180; offset--) {
    const dateStr = addDays(todayStr, offset);
    const dayKey = getDayKey(dateStr);
    if (!habit.scheduledDays.includes(dayKey)) continue;

    const done = isHabitCompleteForDate(store.history, dateStr, habit);
    if (done) {
      streak++;
    } else if (offset === 0) {
      // Pending today does not break ongoing streak built up to yesterday
      continue;
    } else {
      break;
    }
  }

  return streak;
}

export function calculateMomentumPoints(store: HabitXStore, dateStr: string, todayOverride?: string): number {
  const dayProg = calculateDayProgress(store, dateStr);
  const { currentStreak } = calculateGlobalStreak(store, todayOverride);
  const streakContribution = Math.min(25, currentStreak * 2);
  if (dayProg.totalCount === 0) {
    return Math.min(100, currentStreak * 5);
  }
  return Math.min(100, Math.round(dayProg.percentage * 0.75) + streakContribution);
}
