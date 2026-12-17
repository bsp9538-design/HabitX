import { useMemo } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import type { HabitXStore } from '../types/habitx';
import { getTodayISO, getWeekDaysForDate } from '../utils/date';
import { calculateDayProgress } from '../utils/storage';

interface WeekScrubberProps {
  store: HabitXStore;
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  onShiftWeek: (deltaDays: number) => void;
  onJumpToday: () => void;
}

export function WeekScrubber({
  store,
  selectedDate,
  onSelectDate,
  onShiftWeek,
  onJumpToday,
}: WeekScrubberProps) {
  const todayStr = getTodayISO();
  const weekDays = useMemo(
    () => getWeekDaysForDate(selectedDate, selectedDate),
    [selectedDate]
  );

  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const isTodaySelected = selectedDate === todayStr;

  return (
    <section aria-label="7-Day Scrubber Strip" className="mb-4">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="micro-label">7-DAY SCRUBBER</span>
          {!isTodaySelected && (
            <button
              type="button"
              onClick={onJumpToday}
              className="bento-surface inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer"
              style={{ color: 'var(--accent-primary)' }}
            >
              <RotateCcw size={10} />
              <span>Today</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onShiftWeek(-7)}
            className="bento-surface flex h-7 w-7 items-center justify-center rounded-lg transition-all duration-200 active:scale-[0.98] cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Previous week"
            title="Previous week"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            onClick={() => onShiftWeek(7)}
            className="bento-surface flex h-7 w-7 items-center justify-center rounded-lg transition-all duration-200 active:scale-[0.98] cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Next week"
            title="Next week"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5" role="tablist" aria-label="Days of the week">
        {weekDays.map((day) => {
          const prog = calculateDayProgress(store, day.dateStr);
          const pct = Math.min(100, Math.max(0, prog.percentage));
          const offset = circumference * (1 - pct / 100);

          return (
            <button
              key={day.dateStr}
              type="button"
              role="tab"
              aria-selected={day.isSelected}
              onClick={() => onSelectDate(day.dateStr)}
              title={`${day.shortLabel} (${day.dateStr}) — ${pct}%`}
              className="flex flex-col items-center justify-center gap-1 rounded-2xl py-2 px-0.5 transition-all duration-200 active:scale-[0.98] cursor-pointer"
              style={
                day.isSelected
                  ? {
                      backgroundColor: 'var(--text-primary)',
                      color: 'var(--bg-canvas)',
                      boxShadow: 'var(--card-drop-shadow)',
                    }
                  : {
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-card)',
                      color: 'var(--text-secondary)',
                    }
              }
            >
              <span className="text-[10px] font-semibold uppercase tracking-[0.06em] opacity-80">
                {day.shortLabel}
              </span>

              <div className="relative flex h-8 w-8 items-center justify-center">
                <svg
                  className="absolute inset-0 -rotate-90"
                  width="32"
                  height="32"
                  viewBox="0 0 34 34"
                  aria-hidden="true"
                >
                  <circle
                    cx="17"
                    cy="17"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity={day.isSelected ? 0.2 : 0.14}
                    strokeWidth="2.25"
                  />
                  {pct > 0 && (
                    <circle
                      cx="17"
                      cy="17"
                      r={radius}
                      fill="none"
                      stroke="var(--accent-primary)"
                      strokeWidth="2.4"
                      strokeDasharray={circumference}
                      strokeDashoffset={offset}
                      strokeLinecap="round"
                    />
                  )}
                </svg>
                <span className="relative z-10 text-xs font-bold font-mono-tabular">
                  {day.dayNumber}
                </span>
              </div>

              <span
                className="h-1 w-1 rounded-full"
                style={{
                  backgroundColor: day.isToday ? 'var(--accent-primary)' : 'transparent',
                }}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
