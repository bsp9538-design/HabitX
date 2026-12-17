import { useMemo } from 'react';
import { Flame, Sparkles } from 'lucide-react';
import type { DayProgressSummary, HabitXStore } from '../types/habitx';
import { addDays, getTodayISO } from '../utils/date';
import { calculateDayProgress } from '../utils/storage';

interface VelocityBentoProps {
  store: HabitXStore;
  progress: DayProgressSummary;
  currentStreak: number;
  longestStreak: number;
}

const DIAL_TICKS = 24;
const GAUGE_SEGMENTS = 18;

export function VelocityBento({
  store,
  progress,
  currentStreak,
  longestStreak,
}: VelocityBentoProps) {
  const { completedCount, totalCount, percentage } = progress;
  const clampedPct = Math.min(100, Math.max(0, percentage));
  const isComplete = totalCount > 0 && clampedPct === 100;

  // 14-day (7x2) micro-heatmap ending today
  const microHeatmap = useMemo(() => {
    const todayStr = getTodayISO();
    const cells: { dateStr: string; level: 0 | 1 | 2 | 3 | 4; pct: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const dateStr = addDays(todayStr, -i);
      const dayProg = calculateDayProgress(store, dateStr);
      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (dayProg.totalCount > 0) {
        if (dayProg.percentage >= 85) level = 4;
        else if (dayProg.percentage >= 60) level = 3;
        else if (dayProg.percentage >= 30) level = 2;
        else if (dayProg.percentage > 0) level = 1;
      }
      cells.push({ dateStr, level, pct: dayProg.percentage });
    }
    return cells;
  }, [store]);

  const activeSegments = Math.round((clampedPct / 100) * GAUGE_SEGMENTS);
  const cx = 64;
  const cy = 64;
  const radius = 44;
  const tickInner = 54;
  const tickOuter = 59;

  const getHeatBackground = (level: 0 | 1 | 2 | 3 | 4) => {
    if (level === 0) return 'var(--well-bg)';
    if (level === 1) return 'var(--heat-1)';
    if (level === 2) return 'var(--heat-2)';
    if (level === 3) return 'var(--heat-3)';
    return 'var(--heat-4)';
  };

  return (
    <section
      aria-label="Daily Velocity and Streak Summary"
      className="mb-5 grid grid-cols-[55fr_45fr] gap-2.5"
    >
      {/* Left Card (55%): Multi-Segment SVG Radial Gauge */}
      <div
        className={`bento-surface flex flex-col justify-between rounded-2xl p-3.5 transition-all duration-200 ${
          isComplete ? 'velocity-celebrate' : ''
        }`}
        role="progressbar"
        aria-valuenow={clampedPct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Daily Velocity"
      >
        <div className="flex items-center justify-between gap-1">
          <span className="micro-label">DAILY VELOCITY</span>
          {isComplete && (
            <span
              className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-contrast)',
              }}
            >
              <Sparkles size={9} />
              <span>100%</span>
            </span>
          )}
        </div>

        <div className="relative mx-auto my-1 flex h-[128px] w-[128px] items-center justify-center">
          <svg
            width="128"
            height="128"
            viewBox="0 0 128 128"
            aria-hidden="true"
            className="overflow-visible"
          >
            {/* 24 Perimeter Precision Tick Marks */}
            {Array.from({ length: DIAL_TICKS }).map((_, idx) => {
              const angle = ((idx / DIAL_TICKS) * 360 - 90) * (Math.PI / 180);
              const x1 = cx + Math.cos(angle) * tickInner;
              const y1 = cy + Math.sin(angle) * tickInner;
              const x2 = cx + Math.cos(angle) * tickOuter;
              const y2 = cy + Math.sin(angle) * tickOuter;
              const major = idx % 6 === 0;
              return (
                <line
                  key={`tick-${idx}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="var(--text-secondary)"
                  strokeOpacity={major ? 0.55 : 0.22}
                  strokeWidth={major ? 1.8 : 1.1}
                  strokeLinecap="round"
                />
              );
            })}

            {/* Multi-Segment Radial Arcs */}
            {Array.from({ length: GAUGE_SEGMENTS }).map((_, idx) => {
              const segDeg = 360 / GAUGE_SEGMENTS;
              const gap = 5;
              const startRad = ((idx * segDeg - 90 + gap / 2) * Math.PI) / 180;
              const endRad = (((idx + 1) * segDeg - 90 - gap / 2) * Math.PI) / 180;
              const x1 = cx + Math.cos(startRad) * radius;
              const y1 = cy + Math.sin(startRad) * radius;
              const x2 = cx + Math.cos(endRad) * radius;
              const y2 = cy + Math.sin(endRad) * radius;
              const lit = idx < activeSegments;

              return (
                <path
                  key={`seg-${idx}`}
                  d={`M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`}
                  fill="none"
                  stroke={lit ? 'var(--accent-primary)' : 'var(--border-card)'}
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  style={
                    lit
                      ? { filter: 'drop-shadow(0 0 5px color-mix(in srgb, var(--accent-primary) 55%, transparent))' }
                      : undefined
                  }
                />
              );
            })}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span
              className="text-[26px] font-bold leading-none tracking-tight font-mono-tabular"
              style={{ color: 'var(--text-primary)' }}
            >
              {clampedPct}%
            </span>
            <span
              className="mt-1 text-[10px] font-medium font-mono-tabular"
              style={{ color: 'var(--text-secondary)' }}
            >
              {completedCount} / {totalCount} completed
            </span>
          </div>
        </div>
      </div>

      {/* Right Column (45%): 2 Stacked Mini-Cards */}
      <div className="flex flex-col gap-2.5">
        {/* Top Mini-Card: Active Streak */}
        <div className="bento-surface flex flex-1 flex-col justify-between rounded-2xl p-3">
          <div className="flex items-center justify-between gap-1">
            <span className="micro-label" style={{ fontSize: '10px' }}>
              CURRENT STREAK
            </span>
            <span
              className="flex h-6 w-6 items-center justify-center rounded-lg"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--accent-streak) 16%, transparent)',
                color: 'var(--accent-streak)',
                boxShadow: '0 0 14px color-mix(in srgb, var(--accent-streak) 28%, transparent)',
              }}
              aria-hidden="true"
            >
              <Flame size={13} strokeWidth={2.4} />
            </span>
          </div>

          <div className="mt-1 flex items-baseline justify-between gap-1">
            <span
              className="text-[24px] font-bold leading-none font-mono-tabular"
              style={{ color: 'var(--text-primary)' }}
            >
              {currentStreak}d
            </span>
            <span
              className="text-[10px] font-medium font-mono-tabular"
              style={{ color: 'var(--text-secondary)' }}
            >
              Best {longestStreak}d
            </span>
          </div>
        </div>

        {/* Bottom Mini-Card: 14-Day (7x2) Micro-Heatmap */}
        <div className="bento-surface flex flex-1 flex-col justify-between rounded-2xl p-3">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="micro-label" style={{ fontSize: '10px' }}>
              14D HEATMAP
            </span>
            <span
              className="text-[10px] font-medium font-mono-tabular"
              style={{ color: 'var(--text-secondary)' }}
            >
              7×2
            </span>
          </div>

          <div
            className="grid grid-cols-7 gap-1"
            role="img"
            aria-label="14-day consistency micro-heatmap"
          >
            {microHeatmap.map((cell) => (
              <span
                key={cell.dateStr}
                className="aspect-square rounded-[4px]"
                style={{
                  backgroundColor: getHeatBackground(cell.level),
                  border: '1px solid var(--border-card)',
                }}
                title={`${cell.dateStr}: ${cell.pct}%`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
