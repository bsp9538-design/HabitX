import type { HabitDefinition } from '../types/habitx.ts';

export type TimeBucket = 'morning' | 'afternoon' | 'evening' | 'anytime';

/** Parse HH:MM (24h) or 12h string into minutes since midnight (0..1439). */
export function parseMinutes(timeStr?: string): number | null {
  if (!timeStr) return null;
  const trimmed = timeStr.trim();
  if (!trimmed) return null;

  const m24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (m24) {
    const h = Number(m24[1]);
    const min = Number(m24[2]);
    if (h >= 0 && h <= 23 && min >= 0 && min <= 59) return h * 60 + min;
  }

  const m12 = trimmed.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i);
  if (m12) {
    let h = Number(m12[1]);
    const min = Number(m12[2] || '0');
    const period = m12[3].toUpperCase();
    if (h < 1 || h > 12 || min < 0 || min > 59) return null;
    if (period === 'AM') h = h === 12 ? 0 : h;
    else h = h === 12 ? 12 : h + 12;
    return h * 60 + min;
  }

  return null;
}

export function formatTime12h(timeStr?: string): string {
  const mins = parseMinutes(timeStr);
  if (mins === null) return '';
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatHabitTimeRange(habit: Pick<HabitDefinition, 'startTime' | 'endTime'>): string {
  const start = formatTime12h(habit.startTime);
  const end = formatTime12h(habit.endTime);
  if (start && end) return `${start} – ${end}`;
  if (start) return start;
  return '';
}

export function sortHabitsChronologically(habits: HabitDefinition[]): HabitDefinition[] {
  return [...habits].sort((a, b) => {
    const ma = parseMinutes(a.startTime);
    const mb = parseMinutes(b.startTime);
    if (ma === null && mb === null) return 0;
    if (ma === null) return 1;
    if (mb === null) return -1;
    return ma - mb;
  });
}

export function getTimeBucket(habit: HabitDefinition): TimeBucket {
  const mins = parseMinutes(habit.startTime);
  if (mins === null) return 'anytime';
  if (mins < 12 * 60) return 'morning';
  if (mins < 17 * 60) return 'afternoon';
  return 'evening';
}
