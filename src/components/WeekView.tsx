import { useMemo } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Coffee, Flame, RotateCcw } from 'lucide-react';
import type { HabitXStore } from '../types/habitx.ts';
import { CATEGORY_MAP } from '../utils/categories.ts';
import { addDays, formatCompactDate, getTodayISO, getWeekDaysForDate } from '../utils/date.ts';
import { calculateDayProgress, getScheduledHabitsForDate, isHabitCompleteForDate } from '../utils/storage.ts';
import { formatTime12h } from '../utils/time.ts';

interface WeekViewProps {
  store: HabitXStore;
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  onOpenDay: (dateStr: string) => void;
}

export function WeekView({ store, selectedDate, onSelectDate, onOpenDay }: WeekViewProps) {
  const todayStr = getTodayISO();
  const weekDays = useMemo(
    () => getWeekDaysForDate(selectedDate, selectedDate),
    [selectedDate]
  );

  const isCurrentWeek = weekDays.some((d) => d.dateStr === todayStr);

  const weekSummary = useMemo(() => {
    const perDay = weekDays.map((d) => ({
      ...d,
      prog: calculateDayProgress(store, d.dateStr),
      habits: getScheduledHabitsForDate(store.habits, d.dateStr),
    }));
    const total = perDay.reduce((sum, item) => sum + item.prog.totalCount, 0);
    const completed = perDay.reduce((sum, item) => sum + item.prog.completedCount, 0);
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { perDay, total, completed, pct };
  }, [store, weekDays]);

  return (
    <div className="flex flex-col gap-5">
      {/* Week Header Summary Card */}
      <div className="studio-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Weekly Timetable &amp; Overview
            </h2>
            <p className="text-xs font-medium font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
              {formatCompactDate(weekDays[0].dateStr)} – {formatCompactDate(weekDays[6].dateStr)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {!isCurrentWeek && (
              <button
                type="button"
                onClick={() => onSelectDate(todayStr)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--accent-primary)',
                }}
              >
                <RotateCcw size={12} />
                <span>This Week</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelectDate(addDays(selectedDate, -7))}
              className="flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
              aria-label="Previous week"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => onSelectDate(addDays(selectedDate, 7))}
              className="flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
              aria-label="Next week"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="eyebrow">Weekly Completion</span>
            <span className="font-bold font-mono-tabular" style={{ color: 'var(--text-primary)' }}>
              {weekSummary.completed} / {weekSummary.total} ({weekSummary.pct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg-subtle)' }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${weekSummary.pct}%`, backgroundColor: 'var(--accent-primary)' }}
            />
          </div>
        </div>
      </div>

      {/* 7-Day Agenda Columns */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {weekSummary.perDay.map((day) => (
          <div
            key={day.dateStr}
            onClick={() => onOpenDay(day.dateStr)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenDay(day.dateStr);
              }
            }}
            className="studio-card flex cursor-pointer flex-col justify-between rounded-2xl p-4 transition-all hover:-translate-y-0.5"
            style={
              day.isToday
                ? { borderColor: 'var(--accent-primary)', boxShadow: '0 0 0 1px var(--accent-primary)' }
                : undefined
            }
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold uppercase" style={{ color: 'var(--text-primary)' }}>
                    {day.shortLabel}
                  </span>
                  {day.isToday && (
                    <span
                      className="rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase"
                      style={{
                        backgroundColor: 'var(--accent-primary-soft)',
                        color: 'var(--accent-primary)',
                      }}
                    >
                      Today
                    </span>
                  )}
                </div>
                <span className="text-xs font-medium font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
                  {formatCompactDate(day.dateStr)}
                </span>
              </div>

              <div className="mt-2.5 flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono-tabular" style={{ color: 'var(--text-primary)' }}>
                  {day.prog.percentage}%
                </span>
                <span className="text-[11px] font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
                  {day.prog.completedCount}/{day.prog.totalCount}
                </span>
              </div>

              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${day.prog.percentage}%`,
                    backgroundColor: day.prog.qualified ? 'var(--accent-success)' : 'var(--accent-primary)',
                  }}
                />
              </div>

              {/* Scheduled Habits Preview */}
              <div className="mt-3 flex flex-col gap-1.5">
                {day.habits.length === 0 ? (
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    No habits scheduled
                  </span>
                ) : (
                  day.habits.slice(0, 5).map((h) => {
                    const done = isHabitCompleteForDate(store.history, day.dateStr, h);
                    const cat = CATEGORY_MAP[h.category];
                    return (
                      <div key={h.id} className="flex items-center gap-1.5 text-[11px]">
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: done ? 'var(--accent-success)' : cat?.color || 'var(--text-muted)',
                          }}
                        />
                        <span
                          className={`truncate ${done ? 'line-through opacity-55' : ''}`}
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {h.startTime ? `${formatTime12h(h.startTime)} · ` : ''}
                          {h.title}
                        </span>
                      </div>
                    );
                  })
                )}
                {day.habits.length > 5 && (
                  <span className="text-[10px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    +{day.habits.length - 5} more
                  </span>
                )}
              </div>
            </div>

            <div
              className="mt-4 flex items-center justify-between border-t pt-2.5 text-[11px] font-semibold"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              {day.prog.isRestDay ? (
                <span className="inline-flex items-center gap-1" style={{ color: 'var(--accent-primary)' }}>
                  <Coffee size={11} /> Rest Day
                </span>
              ) : day.prog.qualified ? (
                <span className="inline-flex items-center gap-1" style={{ color: 'var(--accent-amber)' }}>
                  <Flame size={11} /> Target Met
                </span>
              ) : (
                <span style={{ color: 'var(--text-secondary)' }}>Open day</span>
              )}
              <ArrowRight size={13} style={{ color: 'var(--text-secondary)' }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
