import { useMemo, useRef } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Coffee, RotateCcw } from 'lucide-react';
import type { HabitXStore } from '../types/habitx.ts';
import { formatDisplayDate, getTodayISO, getWeekDaysForDate } from '../utils/date.ts';
import { calculateDayProgress } from '../utils/storage.ts';

interface WeekStripProps {
  store: HabitXStore;
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  onShiftDays: (delta: number) => void;
  onJumpToday: () => void;
}

export function WeekStrip({
  store,
  selectedDate,
  onSelectDate,
  onShiftDays,
  onJumpToday,
}: WeekStripProps) {
  const datePickerRef = useRef<HTMLInputElement>(null);
  const todayStr = getTodayISO();
  const isTodaySelected = selectedDate === todayStr;

  const weekDays = useMemo(
    () => getWeekDaysForDate(selectedDate, selectedDate),
    [selectedDate]
  );

  const openPicker = () => {
    const el = datePickerRef.current;
    if (!el) return;
    if (typeof el.showPicker === 'function') el.showPicker();
    else el.focus();
  };

  return (
    <section className="studio-card rounded-2xl p-4 sm:p-5" aria-label="Weekly Calendar Strip">
      {/* Top Bar: Active Date + Navigation Arrows */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl" style={{ color: 'var(--text-primary)' }}>
              {isTodaySelected ? 'Today' : weekDays.find((d) => d.isSelected)?.fullLabel || 'Schedule'}
            </h1>
            {isTodaySelected && (
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                style={{
                  backgroundColor: 'var(--accent-primary-soft)',
                  color: 'var(--accent-primary)',
                }}
              >
                Live
              </span>
            )}
          </div>
          <p className="text-xs font-medium sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
            {formatDisplayDate(selectedDate)}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {!isTodaySelected && (
            <button
              type="button"
              onClick={onJumpToday}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--accent-primary)',
              }}
            >
              <RotateCcw size={12} />
              <span>Today</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onShiftDays(-1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
            aria-label="Previous day"
            title="Previous day"
          >
            <ChevronLeft size={16} />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={openPicker}
              className="flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
              aria-label="Pick a specific date"
              title="Jump to date"
            >
              <CalendarIcon size={15} />
            </button>
            <input
              ref={datePickerRef}
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) onSelectDate(e.target.value);
              }}
              className="pointer-events-none absolute inset-0 opacity-0"
              tabIndex={-1}
              aria-hidden="true"
            />
          </div>

          <button
            type="button"
            onClick={() => onShiftDays(1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
            aria-label="Next day"
            title="Next day"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* 7-Day Horizontal Strip */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5" role="tablist" aria-label="Days of week">
        {weekDays.map((day) => {
          const prog = calculateDayProgress(store, day.dateStr);
          return (
            <button
              key={day.dateStr}
              type="button"
              role="tab"
              aria-selected={day.isSelected}
              onClick={() => onSelectDate(day.dateStr)}
              className="flex flex-col items-center rounded-xl border px-1 py-2 transition-all duration-150 active:scale-[0.98] cursor-pointer sm:py-2.5"
              style={
                day.isSelected
                  ? {
                      backgroundColor: 'var(--accent-primary)',
                      borderColor: 'var(--accent-primary)',
                      color: 'var(--accent-contrast)',
                      boxShadow: '0 6px 16px -4px rgba(79, 70, 229, 0.35)',
                    }
                  : {
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'transparent',
                      color: 'var(--text-secondary)',
                    }
              }
            >
              <span className="text-[10px] font-bold uppercase tracking-wider opacity-85">
                {day.shortLabel}
              </span>
              <span
                className="mt-0.5 text-sm font-bold font-mono-tabular sm:text-base"
                style={{ color: day.isSelected ? '#FFFFFF' : 'var(--text-primary)' }}
              >
                {day.dayNumber}
              </span>

              {/* Mini Progress Indicator underneath date */}
              <div className="mt-1.5 flex h-1.5 w-7 items-center justify-center overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                {prog.isRestDay ? (
                  <Coffee size={8} />
                ) : prog.totalCount > 0 ? (
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${prog.percentage}%`,
                      backgroundColor: day.isSelected
                        ? '#FFFFFF'
                        : prog.qualified
                        ? 'var(--accent-success)'
                        : 'var(--accent-primary)',
                    }}
                  />
                ) : null}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
