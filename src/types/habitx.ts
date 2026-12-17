export type ThemeMode = 'light' | 'dark';

export type NavTab = 'today' | 'week' | 'analytics' | 'manage';

export type CategoryId =
  | 'mindfulness'
  | 'fitness'
  | 'coding'
  | 'study'
  | 'work'
  | 'reading'
  | 'health'
  | 'personal';

export type HabitMode = 'binary' | 'counter';

export type EditScope = 'this_day' | 'weekdays_only' | 'all_days';

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface HabitDefinition {
  id: string;
  title: string;
  category: CategoryId;
  mode: HabitMode;
  target: number; // 1 for binary, >= 2 for counter
  unit?: string;
  startTime?: string; // 24h HH:MM (optional)
  endTime?: string; // 24h HH:MM (optional)
  notes?: string;
  scheduledDays: DayKey[];
  createdAt: string; // YYYY-MM-DD
}

export interface DeadlineItem {
  id: string;
  title: string;
  tag?: string;
  dueDate: string; // YYYY-MM-DD
  completed: boolean;
}

export interface DayEntry {
  counts: Record<string, number>;
  restDay?: boolean;
  focusMinutes?: number;
}

export type HistoryMap = Record<string, DayEntry>;

export interface HabitXStore {
  userName?: string;
  habits: HabitDefinition[];
  history: HistoryMap;
  deadlines: DeadlineItem[];
  streakThreshold: number; // e.g. 80
}

export interface DayProgressSummary {
  dateStr: string;
  completedCount: number;
  totalCount: number;
  percentage: number;
  qualified: boolean;
  isRestDay: boolean;
  focusMinutes: number;
}

export interface UndoToastState {
  id: number;
  message: string;
  snapshot: HabitXStore;
}
