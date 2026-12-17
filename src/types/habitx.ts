export type ThemeMode = 'dark' | 'light';

export type NavTab = 'today' | 'insights' | 'rituals';

export type HabitMode = 'binary' | 'counter';

export type TimeOfDay = 'morning' | 'evening';

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export type HabitIconId =
  | 'sparkles'
  | 'droplets'
  | 'dumbbell'
  | 'book'
  | 'moon'
  | 'code'
  | 'flame'
  | 'target'
  | 'heart';

export interface HabitDefinition {
  id: string;
  title: string;
  subtitle?: string;
  icon: HabitIconId;
  mode: HabitMode;
  target: number; // 1 for binary, >= 2 for counter
  unit?: string;
  timeOfDay: TimeOfDay;
  scheduledDays: DayKey[]; // which days of week it repeats on
  createdAt: string; // YYYY-MM-DD
}

export interface DayEntry {
  counts: Record<string, number>; // habitId -> current count (0/1 for binary, 0..target for counter)
}

export type HistoryMap = Record<string, DayEntry>; // YYYY-MM-DD -> DayEntry

export interface HabitXStore {
  habits: HabitDefinition[];
  history: HistoryMap;
}

export interface DayProgressSummary {
  dateStr: string;
  completedCount: number;
  totalCount: number;
  percentage: number;
}

export interface UndoToastState {
  id: number;
  message: string;
  snapshot: HabitXStore;
}
