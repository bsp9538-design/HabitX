import type { DayKey } from '../types/habitx.ts';

export const DAY_ORDER: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export const DAY_LABELS: Record<DayKey, string> = {
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun',
};

const JS_DAY_TO_KEY: DayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export function formatISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayISO(): string {
  return formatISODate(new Date());
}

export function parseISODate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(dateStr: string, offset: number): string {
  const d = parseISODate(dateStr);
  d.setDate(d.getDate() + offset);
  return formatISODate(d);
}

export function getDayKey(dateStr: string): DayKey {
  return JS_DAY_TO_KEY[parseISODate(dateStr).getDay()] || 'mon';
}

export function formatHeaderSubtitle(dateStr: string): string {
  const d = parseISODate(dateStr);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export interface WeekDayPill {
  dateStr: string;
  dayKey: DayKey;
  shortLabel: string;
  dayNumber: number;
  isToday: boolean;
  isSelected: boolean;
}

export function getWeekDaysForDate(anchorDateStr: string, selectedDateStr: string): WeekDayPill[] {
  const anchor = parseISODate(anchorDateStr);
  const jsDay = anchor.getDay(); // 0=Sun..6=Sat
  const diffToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  const mondayStr = addDays(anchorDateStr, diffToMonday);
  const todayStr = getTodayISO();

  return DAY_ORDER.map((dayKey, index) => {
    const dateStr = addDays(mondayStr, index);
    const parsed = parseISODate(dateStr);
    return {
      dateStr,
      dayKey,
      shortLabel: DAY_LABELS[dayKey],
      dayNumber: parsed.getDate(),
      isToday: dateStr === todayStr,
      isSelected: dateStr === selectedDateStr,
    };
  });
}
