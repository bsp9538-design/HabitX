import React, { useMemo } from 'react';
import { Flame, Coffee, Sparkles } from 'lucide-react';
import { useHabitix } from '../context/useHabitix';
import { addDays, getTodayISO, formatShortDate } from '../utils/dateUtils';
import { calculateDayProgress } from '../utils/storage';

const TOTAL_TICKS = 24;
const TOTAL_SEGMENTS = 20;

export default function ProgressBar() {
  const {
    currentDayProgress,
    isCurrentDayRestDay,
    streakThreshold,
    streakStats,
    records,
    customTimetable,
  } = useHabitix();

  const { completed, total, percentage, qualified } = currentDayProgress;
  const clampedPct = Math.min(100, Math.max(0, percentage));
  const isAllComplete = total > 0 && clampedPct === 100 && !isCurrentDayRestDay;

  // 14-day GitHub-style micro-heatmap ending today
  const pulseDays = useMemo(() => {
    const todayStr = getTodayISO();
    const list = [];
    for (let i = 13; i >= 0; i--) {
      const dStr = addDays(todayStr, -i);
      const prog = calculateDayProgress(records, dStr, customTimetable, streakThreshold);
      let level = 0;
      if (prog.percentage >= streakThreshold && prog.total > 0) level = 4;
      else if (prog.percentage >= 55) level = 3;
      else if (prog.percentage >= 25) level = 2;
      else if (prog.percentage > 0) level = 1;
      list.push({
        dateStr: dStr,
        level,
        label: `${formatShortDate(dStr)}: ${prog.completed}/${prog.total} (${prog.percentage}%)`,
        isToday: i === 0,
      });
    }
    return list;
  }, [records, customTimetable, streakThreshold]);

  // Multi-segment radial gauge geometry
  const activeSegments = Math.round((clampedPct / 100) * TOTAL_SEGMENTS);
  const cx = 66;
  const cy = 66;
  const segmentRadius = 46;
  const tickInner = 56;
  const tickOuter = 61;

  return (
    <section className="hero-bento-grid" aria-label="Daily Velocity and Momentum Summary">
      {/* Left Card (60%): Daily Velocity Gauge */}
      <div
        className={`card hero-velocity-card ${isAllComplete ? 'all-complete' : ''}`}
        role="progressbar"
        aria-valuenow={clampedPct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Daily completion velocity"
      >
        <div className="hero-card-header">
          <span className="eyebrow-label">DAILY VELOCITY</span>
          {isCurrentDayRestDay ? (
            <span className="hero-status-chip is-rest">
              <Coffee size={11} />
              <span>REST</span>
            </span>
          ) : isAllComplete ? (
            <span className="hero-status-chip is-complete">
              <Sparkles size={11} />
              <span>COMPLETE</span>
            </span>
          ) : qualified ? (
            <span className="hero-status-chip is-qualified">TARGET MET</span>
          ) : null}
        </div>

        <div className="velocity-gauge-wrap">
          <svg
            className="velocity-gauge-svg"
            width="132"
            height="132"
            viewBox="0 0 132 132"
            aria-hidden="true"
          >
            {/* Outer Precision Dial Tick Marks */}
            {Array.from({ length: TOTAL_TICKS }).map((_, idx) => {
              const angleRad = ((idx / TOTAL_TICKS) * 360 - 90) * (Math.PI / 180);
              const x1 = cx + Math.cos(angleRad) * tickInner;
              const y1 = cy + Math.sin(angleRad) * tickInner;
              const x2 = cx + Math.cos(angleRad) * tickOuter;
              const y2 = cy + Math.sin(angleRad) * tickOuter;
              const isMajor = idx % 6 === 0;
              return (
                <line
                  key={`tick-${idx}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="currentColor"
                  strokeOpacity={isMajor ? 0.35 : 0.14}
                  strokeWidth={isMajor ? 1.8 : 1.1}
                  strokeLinecap="round"
                />
              );
            })}

            {/* Multi-Segment Radial Progress Arcs */}
            {Array.from({ length: TOTAL_SEGMENTS }).map((_, idx) => {
              const segSpan = 360 / TOTAL_SEGMENTS;
              const gapDeg = 4.5;
              const startDeg = idx * segSpan - 90 + gapDeg / 2;
              const endDeg = (idx + 1) * segSpan - 90 - gapDeg / 2;
              const startRad = (startDeg * Math.PI) / 180;
              const endRad = (endDeg * Math.PI) / 180;

              const x1 = cx + Math.cos(startRad) * segmentRadius;
              const y1 = cy + Math.sin(startRad) * segmentRadius;
              const x2 = cx + Math.cos(endRad) * segmentRadius;
              const y2 = cy + Math.sin(endRad) * segmentRadius;
              const lit = idx < activeSegments;

              return (
                <path
                  key={`seg-${idx}`}
                  d={`M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${segmentRadius} ${segmentRadius} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`}
                  fill="none"
                  className={`velocity-segment ${lit ? 'lit' : ''}`}
                  strokeWidth="7"
                  strokeLinecap="round"
                />
              );
            })}
          </svg>

          <div className="velocity-center-readout">
            <div className="velocity-pct font-mono">{clampedPct}%</div>
            <div className="velocity-sub font-mono">
              {completed} / {total} completed
            </div>
          </div>
        </div>

        <div className="hero-velocity-footer">
          {isAllComplete ? (
            <span className="velocity-complete-text">All Rituals Complete</span>
          ) : isCurrentDayRestDay ? (
            <span className="velocity-muted-text">Streak protected today</span>
          ) : total > 0 ? (
            <span className="velocity-muted-text">
              Target ≥ {streakThreshold}% for streak
            </span>
          ) : (
            <span className="velocity-muted-text">Tap + to add rituals</span>
          )}
        </div>
      </div>

      {/* Right Column (40%): Stacked Mini-Tiles */}
      <div className="hero-right-stack">
        {/* Top Tile: Active Streak */}
        <div className="card hero-mini-tile hero-streak-tile">
          <div className="hero-mini-top">
            <span className="eyebrow-label">STREAK</span>
            <span className="amber-flame-badge" aria-hidden="true">
              <Flame size={14} strokeWidth={2.3} />
            </span>
          </div>
          <div className="hero-streak-value font-mono">
            {streakStats.currentStreak}d
          </div>
          <div className="hero-streak-best font-mono">
            Best: {streakStats.bestStreak}d
          </div>
        </div>

        {/* Bottom Tile: 14-Day Micro-Heatmap */}
        <div className="card hero-mini-tile hero-pulse-tile">
          <div className="hero-mini-top" style={{ marginBottom: '8px' }}>
            <span className="eyebrow-label">14D PULSE</span>
            <span className="font-mono" style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
              2W
            </span>
          </div>
          <div className="micro-heatmap-grid" role="img" aria-label="14-day consistency micro-heatmap">
            {pulseDays.map((d) => (
              <span
                key={d.dateStr}
                className={`micro-heat-cell level-${d.level} ${d.isToday ? 'is-today' : ''}`}
                title={d.label}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
