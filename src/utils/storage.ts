import type {
  CategoryId,
  DayKey,
  DayProgressSummary,
  DeadlineItem,
  EditScope,
  HabitDefinition,
  HabitXStore,
  HistoryMap,
  ThemeMode,
} from '../types/habitx.ts';
import { CATEGORY_LIST } from './categories.ts';
import { DAY_ORDER, WEEKDAY_ORDER, addDays, getDayKey, getTodayISO } from './date.ts';
import { sortHabitsChronologically } from './time.ts';

export const STORE_KEY = 'habitx_studio_store_v2';
export const THEME_KEY = 'habitx_studio_theme_v2';

export function createStarterHabits(todayStr: string): HabitDefinition[] {
  return [
    {
      id: 'h_meditation',
      title: 'Morning Meditation & Breathwork',
      category: 'mindfulness',
      mode: 'binary',
      target: 1,
      startTime: '07:15',
      endTime: '07:35',
      notes: '15 min box breathing + intention setting for the day.',
      scheduledDays: [...DAY_ORDER],
      createdAt: addDays(todayStr, -84),
    },
    {
      id: 'h_deep_code',
      title: 'Deep Focus Session',
      category: 'coding',
      mode: 'binary',
      target: 1,
      startTime: '09:30',
      endTime: '11:30',
      notes: 'No notifications. Ship the core milestone before checking messages.',
      scheduledDays: [...WEEKDAY_ORDER],
      createdAt: addDays(todayStr, -84),
    },
    {
      id: 'h_hydration',
      title: 'Daily Hydration',
      category: 'health',
      mode: 'counter',
      target: 8,
      unit: 'glasses',
      scheduledDays: [...DAY_ORDER],
      createdAt: addDays(todayStr, -84),
    },
    {
      id: 'h_workout',
      title: 'Strength Training & Mobility',
      category: 'fitness',
      mode: 'binary',
      target: 1,
      startTime: '18:00',
      endTime: '19:00',
      scheduledDays: ['mon', 'tue', 'thu', 'fri', 'sat'],
      createdAt: addDays(todayStr, -84),
    },
    {
      id: 'h_reading',
      title: 'Evening Reading',
      category: 'reading',
      mode: 'binary',
      target: 1,
      startTime: '21:30',
      endTime: '22:00',
      notes: 'Read at least 15 pages away from screens.',
      scheduledDays: [...DAY_ORDER],
      createdAt: addDays(todayStr, -84),
    },
  ];
}

export function createStarterDeadlines(todayStr: string): DeadlineItem[] {
  return [
    {
      id: 'dl_sprint',
      title: 'Weekly Project Demo',
      tag: 'Work',
      dueDate: addDays(todayStr, 2),
      completed: false,
    },
    {
      id: 'dl_book',
      title: 'Finish System Design Chapters 4–6',
      tag: 'Study',
      dueDate: addDays(todayStr, 5),
      completed: false,
    },
  ];
}

export function createSeedStore(todayOverride?: string): HabitXStore {
  const todayStr = todayOverride || getTodayISO();
  const habits = createStarterHabits(todayStr);
  const deadlines = createStarterDeadlines(todayStr);
  const history: HistoryMap = {};

  for (let offset = -83; offset < 0; offset++) {
    const dateStr = addDays(todayStr, offset);
    const dayKey = getDayKey(dateStr);
    const counts: Record<string, number> = {};
    const inRecentRun = offset >= -13;
    const wave = Math.abs((offset * 29 + dateStr.charCodeAt(8)) % 10);

    habits.forEach((h, i) => {
      if (!h.scheduledDays.includes(dayKey)) return;
      if (inRecentRun) {
        counts[h.id] = h.target;
      } else if (wave >= 3 + (i % 3)) {
        counts[h.id] = h.target;
      } else if (h.mode === 'counter' && wave >= 2) {
        counts[h.id] = Math.max(2, h.target - 3);
      }
    });

    history[dateStr] = {
      counts,
      focusMinutes: inRecentRun ? 50 : wave >= 5 ? 25 : 0,
    };
  }

  history[todayStr] = {
    counts: {
      h_meditation: 1,
      h_deep_code: 1,
      h_hydration: 6,
    },
    focusMinutes: 25,
  };

  return {
    userName: '',
    habits,
    history,
    deadlines,
    streakThreshold: 80,
  };
}

export function createBlankStore(): HabitXStore {
  return {
    userName: '',
    habits: [],
    history: {},
    deadlines: [],
    streakThreshold: 80,
  };
}

export function readTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const val = window.localStorage.getItem(THEME_KEY);
    return val === 'dark' || val === 'light' ? val : 'light';
  } catch {
    return 'light';
  }
}

export function writeTheme(theme: ThemeMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore storage failure
  }
}

export function readStore(): HabitXStore {
  if (typeof window === 'undefined') return createSeedStore();
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<HabitXStore>;
      if (Array.isArray(parsed.habits) && parsed.history && typeof parsed.history === 'object') {
        return {
          userName: typeof parsed.userName === 'string' ? parsed.userName : '',
          habits: parsed.habits,
          history: parsed.history,
          deadlines: Array.isArray(parsed.deadlines) ? parsed.deadlines : [],
          streakThreshold: typeof parsed.streakThreshold === 'number' ? parsed.streakThreshold : 80,
        };
      }
    }
  } catch {
    // fallback to initial starter store
  }
  const initial = createSeedStore();
  writeStore(initial);
  return initial;
}

export function writeStore(store: HabitXStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage failure
  }
}

export function getScheduledHabitsForDate(habits: HabitDefinition[], dateStr: string): HabitDefinition[] {
  const dayKey = getDayKey(dateStr);
  return sortHabitsChronologically(habits.filter((h) => h.scheduledDays.includes(dayKey)));
}

export function getHabitCountForDate(history: HistoryMap, dateStr: string, habitId: string): number {
  return history[dateStr]?.counts?.[habitId] ?? 0;
}

export function isHabitCompleteForDate(history: HistoryMap, dateStr: string, habit: HabitDefinition): boolean {
  return getHabitCountForDate(history, dateStr, habit.id) >= habit.target;
}

export function calculateDayProgress(store: HabitXStore, dateStr: string): DayProgressSummary {
  const scheduled = getScheduledHabitsForDate(store.habits, dateStr);
  const entry = store.history[dateStr];
  const isRestDay = Boolean(entry?.restDay);
  const focusMinutes = entry?.focusMinutes || 0;
  const totalCount = scheduled.length;

  if (totalCount === 0) {
    return { dateStr, completedCount: 0, totalCount: 0, percentage: 0, qualified: false, isRestDay, focusMinutes };
  }

  const completedCount = scheduled.filter((h) => isHabitCompleteForDate(store.history, dateStr, h)).length;
  const percentage = Math.round((completedCount / totalCount) * 100);
  const qualified = percentage >= store.streakThreshold;

  return { dateStr, completedCount, totalCount, percentage, qualified, isRestDay, focusMinutes };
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
    if (prog.isRestDay || prog.totalCount === 0) {
      continue;
    }
    if (prog.qualified) {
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
    const entry = store.history[dateStr];
    if (entry?.restDay) continue;
    const dayKey = getDayKey(dateStr);
    if (!habit.scheduledDays.includes(dayKey)) continue;

    if (isHabitCompleteForDate(store.history, dateStr, habit)) {
      streak++;
    } else if (offset === 0) {
      continue;
    } else {
      break;
    }
  }

  return streak;
}

export interface CategoryConsistencyStat {
  id: CategoryId;
  label: string;
  color: string;
  completedCount: number;
  scheduledCount: number;
  rate: number;
}

export function calculateCategoryConsistency(
  store: HabitXStore,
  lookbackDays = 14,
  todayOverride?: string
): CategoryConsistencyStat[] {
  const todayStr = todayOverride || getTodayISO();
  const buckets: Record<string, { completed: number; total: number }> = {};

  for (let i = 0; i < lookbackDays; i++) {
    const dateStr = addDays(todayStr, -i);
    if (store.history[dateStr]?.restDay) continue;
    const scheduled = getScheduledHabitsForDate(store.habits, dateStr);
    scheduled.forEach((h) => {
      if (!buckets[h.category]) buckets[h.category] = { completed: 0, total: 0 };
      buckets[h.category].total += 1;
      if (isHabitCompleteForDate(store.history, dateStr, h)) {
        buckets[h.category].completed += 1;
      }
    });
  }

  return CATEGORY_LIST.filter((c) => buckets[c.id]?.total > 0).map((cat) => {
    const b = buckets[cat.id];
    return {
      id: cat.id,
      label: cat.label,
      color: cat.color,
      completedCount: b.completed,
      scheduledCount: b.total,
      rate: Math.round((b.completed / b.total) * 100),
    };
  });
}

/**
 * Update a habit cleanly according to scope:
 * - 'all_days': updates the habit everywhere it is scheduled
 * - 'weekdays_only': applies patch to Mon–Fri (splitting weekend days out if needed)
 * - 'this_day': applies patch only to `activeDayKey` (splitting multi-day habit & preserving counts)
 */
export function updateHabitWithScope(
  store: HabitXStore,
  habitId: string,
  activeDayKey: DayKey,
  activeDateStr: string,
  patch: Omit<HabitDefinition, 'id' | 'createdAt'>,
  scope: EditScope
): HabitXStore {
  const existing = store.habits.find((h) => h.id === habitId);
  if (!existing) return store;

  if (scope === 'all_days' || existing.scheduledDays.length <= 1) {
    const nextHabits = store.habits.map((h) =>
      h.id === habitId ? { ...h, ...patch, scheduledDays: patch.scheduledDays.length > 0 ? patch.scheduledDays : h.scheduledDays } : h
    );
    return { ...store, habits: nextHabits };
  }

  if (scope === 'this_day') {
    const remainingDays = existing.scheduledDays.filter((d) => d !== activeDayKey);
    if (remainingDays.length === 0) {
      const nextHabits = store.habits.map((h) => (h.id === habitId ? { ...h, ...patch } : h));
      return { ...store, habits: nextHabits };
    }

    const splitHabit: HabitDefinition = {
      ...existing,
      ...patch,
      id: `${existing.id}_day_${Date.now()}`,
      scheduledDays: [activeDayKey],
    };

    const nextHabits = store.habits.map((h) =>
      h.id === habitId ? { ...h, scheduledDays: remainingDays } : h
    );
    nextHabits.push(splitHabit);

    // Preserve active date count under the new split ID
    const prevEntry = store.history[activeDateStr] || { counts: {} };
    const prevVal = prevEntry.counts[habitId] ?? 0;
    const nextCounts = { ...prevEntry.counts };
    delete nextCounts[habitId];
    if (prevVal > 0) nextCounts[splitHabit.id] = prevVal;

    return {
      ...store,
      habits: nextHabits,
      history: {
        ...store.history,
        [activeDateStr]: { ...prevEntry, counts: nextCounts },
      },
    };
  }

  // 'weekdays_only'
  const weekendDays = existing.scheduledDays.filter((d) => d === 'sat' || d === 'sun');
  const weekdayDays = existing.scheduledDays.filter((d) => WEEKDAY_ORDER.includes(d));

  if (weekendDays.length === 0) {
    const nextHabits = store.habits.map((h) =>
      h.id === habitId ? { ...h, ...patch, scheduledDays: weekdayDays } : h
    );
    return { ...store, habits: nextHabits };
  }

  const weekdayVersion: HabitDefinition = {
    ...existing,
    ...patch,
    id: `${existing.id}_wk_${Date.now()}`,
    scheduledDays: weekdayDays.length > 0 ? weekdayDays : [...WEEKDAY_ORDER],
  };

  const nextHabits = store.habits.map((h) =>
    h.id === habitId ? { ...h, scheduledDays: weekendDays } : h
  );
  nextHabits.push(weekdayVersion);

  return { ...store, habits: nextHabits };
}
