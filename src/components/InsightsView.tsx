import { useMemo } from 'react';
import { Award, Flame, CalendarDays, BarChart3 } from 'lucide-react';
import type { HabitXStore } from '../types/habitx';
import { addDays, formatHeaderSubtitle, getDayKey, getTodayISO } from '../utils/date';
import { calculateDayProgress, calculateGlobalStreak } from '../utils/storage';

interface InsightsViewProps {
  store: HabitXStore;
  onInspectDate: (dateStr: string) => void;
}

export function InsightsView({ store, onInspectDate }: InsightsViewProps) {
  const todayStr = getTodayISO();

  const { currentStreak, longestStreak } = useMemo(
    () => calculateGlobalStreak(store, todayStr),
    [store, todayStr]
  );

  // 7-day completion bar chart (last 7 days ending today)
  const sevenDayBars = useMemo(() => {
    const bars: { dateStr: string; dayShort: string; percentage: number; completedCount: number; totalCount: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const dateStr = addDays(todayStr, -i);
      const prog = calculateDayProgress(store, dateStr);
      bars.push({
        dateStr,
        dayShort: getDayKey(dateStr).toUpperCase(),
        percentage: prog.percentage,
        completedCount: prog.completedCount,
        totalCount: prog.totalCount,
      });
    }
    return bars;
  }, [store, todayStr]);

  // 90-day contribution heatmap ending today (grouped into columns for crisp 7-row mobile grid)
  const ninetyDayGrid = useMemo(() => {
    const cells: {
      dateStr: string;
      percentage: number;
      completedCount: number;
      totalCount: number;
      level: 0 | 1 | 2 | 3 | 4;
    }[] = [];

    for (let i = 89; i >= 0; i--) {
      const dateStr = addDays(todayStr, -i);
      const prog = calculateDayProgress(store, dateStr);
      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (prog.totalCount > 0) {
        if (prog.percentage >= 85) level = 4;
        else if (prog.percentage >= 60) level = 3;
        else if (prog.percentage >= 30) level = 2;
        else if (prog.percentage > 0) level = 1;
      }
      cells.push({
        dateStr,
        percentage: prog.percentage,
        completedCount: prog.completedCount,
        totalCount: prog.totalCount,
        level,
      });
    }
    return cells;
  }, [store, todayStr]);

  const weeklyAvg = useMemo(() => {
    const total = sevenDayBars.reduce((acc, b) => acc + b.totalCount, 0);
    const done = sevenDayBars.reduce((acc, b) => acc + b.completedCount, 0);
    return total > 0 ? Math.round((done / total) * 100) : 0;
  }, [sevenDayBars]);

  const getHeatColor = (level: 0 | 1 | 2 | 3 | 4) => {
    if (level === 0) return 'var(--well-bg)';
    if (level === 1) return 'var(--heat-1)';
    if (level === 2) return 'var(--heat-2)';
    if (level === 3) return 'var(--heat-3)';
    return 'var(--heat-4)';
  };

  return (
    <div className="flex flex-col gap-4 pb-6">
      {/* Longest Streak + Active Streak Hero Cards */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="bento-surface rounded-2xl p-3.5">
          <div className="flex items-center justify-between">
            <span className="micro-label">LONGEST STREAK</span>
            <Award size={15} style={{ color: 'var(--accent-primary)' }} />
          </div>
          <div
            className="mt-2 text-[28px] font-bold leading-none font-mono-tabular"
            style={{ color: 'var(--text-primary)' }}
          >
            {longestStreak}d
          </div>
          <div className="mt-1 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            All-time peak run
          </div>
        </div>

        <div className="bento-surface rounded-2xl p-3.5">
          <div className="flex items-center justify-between">
            <span className="micro-label">ACTIVE STREAK</span>
            <Flame size={15} style={{ color: 'var(--accent-streak)' }} />
          </div>
          <div
            className="mt-2 text-[28px] font-bold leading-none font-mono-tabular"
            style={{ color: 'var(--text-primary)' }}
          >
            {currentStreak}d
          </div>
          <div className="mt-1 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            7-day avg: <span className="font-mono-tabular font-semibold">{weeklyAvg}%</span>
          </div>
        </div>
      </div>

      {/* 7-Day Completion Bar Chart */}
      <section className="bento-surface rounded-2xl p-4" aria-label="7-Day Completion Bar Chart">
        <div className="mb-3 flex items-center justify-between">
          <span className="micro-label flex items-center gap-1.5">
            <BarChart3 size={12} style={{ color: 'var(--accent-primary)' }} />
            <span>7-DAY COMPLETION</span>
          </span>
          <span className="text-[11px] font-semibold font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
            {weeklyAvg}% AVG
          </span>
        </div>

        <div className="flex h-40 items-end justify-between gap-2 pt-4">
          {sevenDayBars.map((bar) => (
            <button
              key={bar.dateStr}
              type="button"
              onClick={() => onInspectDate(bar.dateStr)}
              title={`${formatHeaderSubtitle(bar.dateStr)}: ${bar.completedCount}/${bar.totalCount} (${bar.percentage}%)`}
              className="flex h-full flex-1 flex-col items-center justify-end gap-1.5 transition-all duration-200 active:scale-[0.98] cursor-pointer"
            >
              <span
                className="text-[10px] font-semibold font-mono-tabular"
                style={{ color: 'var(--text-secondary)' }}
              >
                {bar.percentage}%
              </span>
              <div
                className="w-full max-w-[26px] rounded-t-md rounded-b-sm transition-all duration-300"
                style={{
                  height: `${Math.max(6, bar.percentage)}%`,
                  backgroundColor:
                    bar.percentage >= 80
                      ? 'var(--accent-primary)'
                      : 'color-mix(in srgb, var(--accent-primary) 42%, var(--well-bg))',
                  boxShadow: bar.percentage >= 80 ? 'var(--accent-glow)' : undefined,
                }}
              />
              <span
                className="text-[10px] font-semibold"
                style={{ color: 'var(--text-secondary)' }}
              >
                {bar.dayShort}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 90-Day Contribution Heatmap */}
      <section className="bento-surface rounded-2xl p-4" aria-label="90-Day Contribution Heatmap">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="micro-label flex items-center gap-1.5">
            <CalendarDays size={12} style={{ color: 'var(--accent-primary)' }} />
            <span>90-DAY MOMENTUM GRID</span>
          </span>
          <div className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--text-secondary)' }}>
            <span>Less</span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <span
                key={lvl}
                className="h-2.5 w-2.5 rounded-[3px]"
                style={{
                  backgroundColor: getHeatColor(lvl),
                  border: '1px solid var(--border-card)',
                }}
              />
            ))}
            <span>More</span>
          </div>
        </div>

        <div className="grid grid-cols-[repeat(15,minmax(0,1fr))] gap-1">
          {ninetyDayGrid.map((cell) => (
            <button
              key={cell.dateStr}
              type="button"
              onClick={() => onInspectDate(cell.dateStr)}
              title={`${formatHeaderSubtitle(cell.dateStr)} — ${cell.completedCount}/${cell.totalCount} (${cell.percentage}%)`}
              aria-label={`${cell.dateStr}: ${cell.percentage}% completed`}
              className="aspect-square rounded-[3px] transition-all duration-200 hover:scale-110 active:scale-[0.98] cursor-pointer"
              style={{
                backgroundColor: getHeatColor(cell.level),
                border:
                  cell.dateStr === todayStr
                    ? '1.5px solid var(--text-primary)'
                    : '1px solid var(--border-card)',
              }}
            />
          ))}
        </div>
        <p className="mt-2.5 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
          Tap any cell to jump directly to that day in Today view.
        </p>
      </section>
    </div>
  );
}
