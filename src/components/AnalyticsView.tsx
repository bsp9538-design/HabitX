import { useMemo, useState } from 'react';
import { Award, BarChart3, CalendarDays, CheckCircle2, Flame, Timer } from 'lucide-react';
import type { HabitXStore } from '../types/habitx.ts';
import { CATEGORY_MAP } from '../utils/categories.ts';
import { addDays, formatCompactDate, getDayKey, getTodayISO } from '../utils/date.ts';
import {
  calculateCategoryConsistency,
  calculateDayProgress,
  calculateGlobalStreak,
  calculateHabitStreak,
  getScheduledHabitsForDate,
  isHabitCompleteForDate,
} from '../utils/storage.ts';

interface AnalyticsViewProps {
  store: HabitXStore;
  onJumpToDate: (dateStr: string) => void;
}

export function AnalyticsView({ store, onJumpToDate }: AnalyticsViewProps) {
  const [lookbackDays, setLookbackDays] = useState<7 | 14 | 30>(14);
  const todayStr = getTodayISO();

  const { currentStreak, longestStreak } = useMemo(
    () => calculateGlobalStreak(store, todayStr),
    [store, todayStr]
  );

  const summaryStats = useMemo(() => {
    let totalDone = 0;
    let totalFocus = 0;
    Object.entries(store.history).forEach(([dStr, entry]) => {
      totalFocus += entry.focusMinutes || 0;
      const scheduled = getScheduledHabitsForDate(store.habits, dStr);
      scheduled.forEach((h) => {
        if (isHabitCompleteForDate(store.history, dStr, h)) totalDone++;
      });
    });
    return { totalDone, totalFocus };
  }, [store]);

  const sevenDayBars = useMemo(() => {
    const arr = [];
    for (let i = 6; i >= 0; i--) {
      const dateStr = addDays(todayStr, -i);
      const prog = calculateDayProgress(store, dateStr);
      arr.push({
        shortDay: getDayKey(dateStr).toUpperCase(),
        dateLabel: formatCompactDate(dateStr),
        ...prog,
      });
    }
    return arr;
  }, [store, todayStr]);

  const weeklyAvg = useMemo(() => {
    const sumTotal = sevenDayBars.reduce((acc, d) => acc + d.totalCount, 0);
    const sumDone = sevenDayBars.reduce((acc, d) => acc + d.completedCount, 0);
    return sumTotal > 0 ? Math.round((sumDone / sumTotal) * 100) : 0;
  }, [sevenDayBars]);

  const categoryStats = useMemo(
    () => calculateCategoryConsistency(store, lookbackDays, todayStr),
    [store, lookbackDays, todayStr]
  );

  const heatmapCells = useMemo(() => {
    const cells = [];
    for (let i = 83; i >= 0; i--) {
      const dateStr = addDays(todayStr, -i);
      const prog = calculateDayProgress(store, dateStr);
      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (prog.totalCount > 0) {
        if (prog.qualified) level = 4;
        else if (prog.percentage >= 55) level = 3;
        else if (prog.percentage >= 25) level = 2;
        else if (prog.percentage > 0) level = 1;
      }
      cells.push({ dateStr, level, prog });
    }
    return cells;
  }, [store, todayStr]);

  const habitLeaderboard = useMemo(
    () =>
      store.habits
        .map((h) => ({
          habit: h,
          streak: calculateHabitStreak(store, h, todayStr),
        }))
        .sort((a, b) => b.streak - a.streak),
    [store, todayStr]
  );

  const heatBg = (level: 0 | 1 | 2 | 3 | 4) => {
    if (level === 0) return 'var(--bg-subtle)';
    if (level === 1) return 'var(--heat-1)';
    if (level === 2) return 'var(--heat-2)';
    if (level === 3) return 'var(--heat-3)';
    return 'var(--heat-4)';
  };

  return (
    <div className="flex flex-col gap-5">
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="studio-card rounded-2xl p-4">
          <div className="eyebrow flex items-center gap-1.5">
            <Flame size={13} style={{ color: 'var(--accent-amber)' }} />
            <span>Current Streak</span>
          </div>
          <div className="mt-2 text-2xl font-bold font-mono-tabular sm:text-3xl" style={{ color: 'var(--text-primary)' }}>
            {currentStreak}d
          </div>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
            Target ≥ {store.streakThreshold}% daily
          </p>
        </div>

        <div className="studio-card rounded-2xl p-4">
          <div className="eyebrow flex items-center gap-1.5">
            <Award size={13} style={{ color: 'var(--accent-primary)' }} />
            <span>Longest Streak</span>
          </div>
          <div className="mt-2 text-2xl font-bold font-mono-tabular sm:text-3xl" style={{ color: 'var(--text-primary)' }}>
            {longestStreak}d
          </div>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
            Personal best run
          </p>
        </div>

        <div className="studio-card rounded-2xl p-4">
          <div className="eyebrow flex items-center gap-1.5">
            <BarChart3 size={13} style={{ color: 'var(--accent-success)' }} />
            <span>7-Day Average</span>
          </div>
          <div className="mt-2 text-2xl font-bold font-mono-tabular sm:text-3xl" style={{ color: 'var(--text-primary)' }}>
            {weeklyAvg}%
          </div>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
            Last 7 calendar days
          </p>
        </div>

        <div className="studio-card rounded-2xl p-4">
          <div className="eyebrow flex items-center gap-1.5">
            <Timer size={13} style={{ color: 'var(--accent-primary)' }} />
            <span>Total Focus</span>
          </div>
          <div className="mt-2 text-2xl font-bold font-mono-tabular sm:text-3xl" style={{ color: 'var(--text-primary)' }}>
            {summaryStats.totalFocus >= 60
              ? `${Math.floor(summaryStats.totalFocus / 60)}h ${summaryStats.totalFocus % 60}m`
              : `${summaryStats.totalFocus}m`}
          </div>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
            {summaryStats.totalDone} habits logged
          </p>
        </div>
      </div>

      {/* 7-Day Activity + Category Consistency */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* 7-Day Bar Chart */}
        <section className="studio-card rounded-2xl p-5" aria-label="Last 7 Days Completion Chart">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              7-Day Completion Velocity
            </h3>
            <span className="text-xs font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
              Goal ≥ {store.streakThreshold}%
            </span>
          </div>

          <div className="flex h-44 items-end justify-between gap-2 pt-4">
            {sevenDayBars.map((d) => (
              <button
                key={d.dateStr}
                type="button"
                onClick={() => onJumpToDate(d.dateStr)}
                className="flex h-full flex-1 flex-col items-center justify-end gap-1.5 cursor-pointer"
                title={`${d.dateLabel}: ${d.completedCount}/${d.totalCount} (${d.percentage}%)`}
              >
                <span className="text-[11px] font-bold font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
                  {d.percentage}%
                </span>
                <div
                  className="w-full max-w-[32px] rounded-t-lg rounded-b-sm transition-all duration-300"
                  style={{
                    height: `${Math.max(5, d.percentage)}%`,
                    backgroundColor: d.qualified ? 'var(--accent-success)' : 'var(--accent-primary)',
                  }}
                />
                <span className="text-[11px] font-bold" style={{ color: 'var(--text-primary)' }}>
                  {d.shortDay}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Category Consistency */}
        <section className="studio-card rounded-2xl p-5" aria-label="Category Consistency">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              Category Consistency
            </h3>
            <div className="flex gap-1 rounded-lg p-0.5" style={{ backgroundColor: 'var(--bg-subtle)' }}>
              {([7, 14, 30] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setLookbackDays(days)}
                  className="rounded-md px-2.5 py-1 text-[11px] font-bold font-mono-tabular cursor-pointer"
                  style={
                    lookbackDays === days
                      ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  {days}D
                </button>
              ))}
            </div>
          </div>

          {categoryStats.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              No scheduled categories in this window yet.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {categoryStats.map((cat) => (
                <div key={cat.id}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {cat.label}
                    </span>
                    <span className="font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
                      {cat.completedCount}/{cat.scheduledCount} · <strong>{cat.rate}%</strong>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${cat.rate}%`, backgroundColor: cat.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 84-Day Heatmap + Habit Streak Leaderboard */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="studio-card rounded-2xl p-5" aria-label="84-Day Activity Heatmap">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              <CalendarDays size={15} style={{ color: 'var(--accent-primary)' }} />
              <span>84-Day Consistency Map</span>
            </h3>
            <div className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--text-secondary)' }}>
              <span>Less</span>
              {([0, 1, 2, 3, 4] as const).map((lvl) => (
                <span key={lvl} className="h-2.5 w-2.5 rounded-[3px]" style={{ backgroundColor: heatBg(lvl) }} />
              ))}
              <span>More</span>
            </div>
          </div>

          <div className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1.5">
            {heatmapCells.map((cell) => (
              <button
                key={cell.dateStr}
                type="button"
                onClick={() => onJumpToDate(cell.dateStr)}
                title={`${formatCompactDate(cell.dateStr)}: ${cell.prog.completedCount}/${cell.prog.totalCount} (${cell.prog.percentage}%)`}
                className="aspect-square rounded-[4px] transition-transform hover:scale-110 cursor-pointer"
                style={{
                  backgroundColor: heatBg(cell.level),
                  outline: cell.dateStr === todayStr ? '2px solid var(--accent-primary)' : undefined,
                  outlineOffset: '1px',
                }}
              />
            ))}
          </div>
        </section>

        <section className="studio-card rounded-2xl p-5" aria-label="Per-Habit Streaks">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
            <CheckCircle2 size={15} style={{ color: 'var(--accent-success)' }} />
            <span>Per-Habit Streaks</span>
          </h3>

          {habitLeaderboard.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Add habits to see individual streak rankings.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {habitLeaderboard.map(({ habit, streak }) => {
                const cat = CATEGORY_MAP[habit.category];
                return (
                  <div
                    key={habit.id}
                    className="flex items-center justify-between rounded-xl border px-3 py-2.5"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: cat?.color || 'var(--accent-primary)' }}
                      />
                      <span className="truncate text-xs font-semibold sm:text-sm" style={{ color: 'var(--text-primary)' }}>
                        {habit.title}
                      </span>
                    </div>
                    <span
                      className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold font-mono-tabular"
                      style={{
                        backgroundColor: streak > 0 ? 'var(--accent-amber-soft)' : 'var(--bg-card)',
                        color: streak > 0 ? 'var(--accent-amber)' : 'var(--text-secondary)',
                      }}
                    >
                      <Flame size={11} />
                      <span>{streak}d</span>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
