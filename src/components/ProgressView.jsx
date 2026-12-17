import React, { useMemo, useState } from 'react';
import { Flame, Trophy, CheckCircle, BarChart3, Info, CalendarDays, Download, Sparkles } from 'lucide-react';
import { useHabitix } from '../context/useHabitix';
import { CATEGORIES } from '../data/timetable';
import { getTodayISO, addDays, getDayShortName, formatShortDate } from '../utils/dateUtils';
import {
  calculateDayProgress,
  calculateConsistencyMetrics,
  getUniqueScheduledTasks,
  calculateTaskStreaksMap,
  getHeatmapDays,
  calculateAnalyticsInsights,
  exportAnalyticsCSV,
} from '../utils/storage';

export default function ProgressView() {
  const {
    streakStats,
    streakThreshold,
    records,
    customTimetable,
    allCategories,
    setSelectedDate,
    setActiveTab,
  } = useHabitix();
  const [lookbackDays, setLookbackDays] = useState(14);
  const todayStr = getTodayISO();

  // Compute consistency metrics from real data (7 / 14 / 30 days lookback)
  const consistency = useMemo(
    () => calculateConsistencyMetrics(records, lookbackDays, customTimetable, allCategories),
    [records, lookbackDays, customTimetable, allCategories]
  );

  // Analytics insights (Best day of week, total focus, active average)
  const insights = useMemo(
    () => calculateAnalyticsInsights(records, customTimetable, lookbackDays, streakThreshold, todayStr),
    [records, customTimetable, lookbackDays, streakThreshold, todayStr]
  );

  // 35-day Monday-aligned activity heatmap
  const heatmapDays = useMemo(
    () => getHeatmapDays(records, 5, customTimetable, todayStr, streakThreshold),
    [records, customTimetable, todayStr, streakThreshold]
  );

  // Compute 7-day completion trend (last 7 days ending today)
  const recentDays = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const dStr = addDays(todayStr, -i);
      const progress = calculateDayProgress(records, dStr, customTimetable, streakThreshold);
      days.push({
        dateStr: dStr,
        dayShort: getDayShortName(dStr),
        displayDate: formatShortDate(dStr),
        isToday: dStr === todayStr,
        ...progress,
      });
    }
    return days;
  }, [records, todayStr, customTimetable, streakThreshold]);

  const handleExportCSV = () => {
    const csv = exportAnalyticsCSV(records, customTimetable, lookbackDays, streakThreshold, todayStr);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `habitix-analytics-${todayStr}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Individual task streaks for all scheduled habits
  const individualTaskStreaks = useMemo(() => {
    const uniqueTasks = getUniqueScheduledTasks(customTimetable);
    const streaksMap = calculateTaskStreaksMap(records, uniqueTasks, customTimetable);
    return uniqueTasks
      .map((task) => ({
        task,
        ...(streaksMap[task.id] || { currentStreak: 0, bestStreak: 0, completedCount: 0 }),
      }))
      .sort((a, b) => b.currentStreak - a.currentStreak || b.bestStreak - a.bestStreak);
  }, [records, customTimetable]);

  // Calculate this week's completion average
  const totalRecentTasks = recentDays.reduce((acc, d) => acc + d.total, 0);
  const completedRecentTasks = recentDays.reduce((acc, d) => acc + d.completed, 0);
  const weeklyPct = totalRecentTasks > 0
    ? Math.round((completedRecentTasks / totalRecentTasks) * 100)
    : 0;

  return (
    <div className="progress-view-wrapper">
      {/* 4 Overview Metric Cards */}
      <div className="stats-overview-grid">
        {/* Current Streak */}
        <div className="card stat-metric-card card-yellow-edge">
          <div className="stat-label-small" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Flame size={14} color="var(--coral)" />
            <span>Current Streak</span>
          </div>
          <div className="stat-value-big font-mono">
            {streakStats.currentStreak} <span style={{ fontSize: '0.9rem', fontWeight: 700 }}>DAYS</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            {streakStats.todayQualified ? '🔥 Qualified today' : `Maintain ≥ ${streakThreshold}% today`}
          </div>
        </div>

        {/* Best Streak */}
        <div className="card stat-metric-card card-yellow-edge">
          <div className="stat-label-small" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Trophy size={14} color="var(--yellow)" />
            <span>Best Streak</span>
          </div>
          <div className="stat-value-big font-mono">
            {streakStats.bestStreak} <span style={{ fontSize: '0.9rem', fontWeight: 700 }}>DAYS</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            All-time longest streak
          </div>
        </div>

        {/* 7-Day Completion */}
        <div className="card stat-metric-card card-teal-edge">
          <div className="stat-label-small" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <BarChart3 size={14} color="var(--teal)" />
            <span>Weekly Average</span>
          </div>
          <div className="stat-value-big font-mono">
            {weeklyPct}%
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            Across last 7 calendar days
          </div>
        </div>

        {/* All-time Completed Tasks */}
        <div className="card stat-metric-card" style={{ borderTop: '5px solid var(--primary-dark)' }}>
          <div className="stat-label-small" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <CheckCircle size={14} color="var(--primary-dark)" />
            <span>Completed Tasks</span>
          </div>
          <div className="stat-value-big font-mono">
            {consistency.totalCompletedAllTime}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            {consistency.totalFocusMinutesAllTime > 0
              ? `${consistency.totalFocusMinutesAllTime}m focus logged`
              : 'Total checked habits'}
          </div>
        </div>
      </div>

      {/* Analytics Controls + Insights Summary */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="chart-header-row" style={{ marginBottom: '12px' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 900, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={17} color="var(--teal)" />
            <span>Productivity Insights</span>
          </h3>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <div className="filter-pills-group" role="group" aria-label="Analytics lookback window">
              {[7, 14, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`filter-pill-btn font-mono ${lookbackDays === d ? 'active' : ''}`}
                  onClick={() => setLookbackDays(d)}
                >
                  {d}D
                </button>
              ))}
            </div>

            <button
              type="button"
              className="btn-secondary"
              onClick={handleExportCSV}
              style={{ minHeight: '34px', padding: '4px 10px', fontSize: '0.78rem' }}
              title="Download CSV analytics report"
            >
              <Download size={14} />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="insights-mini-grid">
          <div className="insight-mini-box">
            <span className="insight-mini-label">Best Day ({lookbackDays}d)</span>
            <strong className="font-mono insight-mini-val">
              {insights.bestDayLabel ? `${insights.bestDayLabel} (${insights.bestDayAvg}%)` : 'No data yet'}
            </strong>
          </div>
          <div className="insight-mini-box">
            <span className="insight-mini-label">Active Day Avg</span>
            <strong className="font-mono insight-mini-val">{insights.overallAvgPct}%</strong>
          </div>
          <div className="insight-mini-box">
            <span className="insight-mini-label">Focus Time ({lookbackDays}d)</span>
            <strong className="font-mono insight-mini-val">
              {insights.totalFocusMinutes >= 60
                ? `${Math.floor(insights.totalFocusMinutes / 60)}h ${insights.totalFocusMinutes % 60}m`
                : `${insights.totalFocusMinutes}m`}
            </strong>
          </div>
        </div>
      </div>

      {/* Routine Consistency Cards (Dynamic from active scheduled categories) */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 900, textTransform: 'uppercase', marginBottom: '14px' }}>
          Core Routine Consistency
        </h3>

        {consistency.categories.length === 0 ? (
          <div className="empty-state-box" style={{ padding: '20px' }}>
            <p className="empty-state-title" style={{ fontSize: '0.95rem' }}>No routines scheduled</p>
            <p className="empty-state-desc" style={{ fontSize: '0.82rem' }}>
              Add tasks to your schedule to track consistency by category.
            </p>
          </div>
        ) : (
          <div className="consistency-section">
            {consistency.categories.map((cat) => (
              <div
                key={cat.id}
                className="card consistency-card"
                style={{ borderLeftColor: cat.accent }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <span aria-hidden="true">{cat.icon}</span>
                  <span style={{ fontSize: '0.88rem', fontWeight: 800, textTransform: 'uppercase' }}>
                    {cat.label}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '6px' }}>
                  <span className="font-mono" style={{ fontSize: '1.6rem', fontWeight: 900 }}>
                    {cat.rate}%
                  </span>
                  <span className="font-mono" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {cat.completedDays} / {cat.scheduledDays} days
                  </span>
                </div>

                <div className="progress-bar-container" style={{ height: '12px' }}>
                  <div
                    className="progress-bar-fill"
                    style={{ width: `${cat.rate}%`, background: cat.accent }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
          <Info size={14} />
          <span>Consistency is computed dynamically from scheduled tasks in the last {lookbackDays} days.</span>
        </div>
      </div>

      {/* 7-Day Real Completion Bar Chart */}
      <div className="card chart-container-card" style={{ marginBottom: '24px' }}>
        <div className="chart-header-row">
          <h3 style={{ fontSize: '1.1rem', fontWeight: 900, textTransform: 'uppercase' }}>
            Last 7 Days Activity
          </h3>
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
            Goal: ≥ {streakThreshold}% (Streak target)
          </span>
        </div>

        <div className="chart-bars-wrapper" aria-label="7 Day Activity Chart">
          {recentDays.map((d) => {
            const barHeightPct = Math.max(4, d.percentage);
            const isQualified = d.qualified;

            return (
              <div key={d.dateStr} className="chart-bar-col">
                <span className="chart-bar-pct font-mono">
                  {d.percentage}%
                </span>

                <div
                  className="chart-bar-fill"
                  style={{
                    height: `${barHeightPct}%`,
                    backgroundColor: isQualified ? 'var(--yellow)' : 'var(--teal)',
                  }}
                  title={`${d.displayDate}: ${d.completed}/${d.total} (${d.percentage}%)`}
                />

                <span className="chart-bar-label">
                  {d.dayShort}
                </span>
                <span className="chart-bar-date font-mono">
                  {d.displayDate}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 35-Day Activity Heatmap */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="chart-header-row">
          <h3 style={{ fontSize: '1.1rem', fontWeight: 900, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CalendarDays size={18} color="var(--teal)" />
            <span>35-Day Consistency Heatmap</span>
          </h3>
          <div className="heatmap-legend">
            <span>Less</span>
            <span className="heatmap-cell level-0" />
            <span className="heatmap-cell level-1" />
            <span className="heatmap-cell level-2" />
            <span className="heatmap-cell level-3" />
            <span className="heatmap-cell level-4" />
            <span>More</span>
            <span className="heatmap-cell level-rest" title="Rest Day" style={{ marginLeft: '6px' }} />
            <span>Rest</span>
          </div>
        </div>

        <div className="heatmap-weekdays-header">
          <span>MON</span>
          <span>TUE</span>
          <span>WED</span>
          <span>THU</span>
          <span>FRI</span>
          <span>SAT</span>
          <span>SUN</span>
        </div>

        <div className="heatmap-grid" role="grid" aria-label="35-day activity heatmap">
          {heatmapDays.map((day) => {
            const levelClass = day.isFuture ? 'is-future' : day.level === -1 ? 'level-rest' : `level-${day.level}`;
            const label = day.isFuture
              ? `${formatShortDate(day.dateStr)} (Future)`
              : day.isRestDay
              ? `${formatShortDate(day.dateStr)}: Rest Day`
              : `${formatShortDate(day.dateStr)}: ${day.completed}/${day.total} (${day.percentage}%)`;

            return (
              <button
                key={day.dateStr}
                type="button"
                className={`heatmap-tile ${levelClass} ${day.isToday ? 'is-today' : ''}`}
                disabled={day.isFuture}
                onClick={() => {
                  setSelectedDate(day.dateStr);
                  setActiveTab('today');
                }}
                title={label}
                aria-label={label}
              >
                <span className="font-mono">{Number(day.dateStr.split('-')[2])}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Individual Task Streaks */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 900, textTransform: 'uppercase' }}>
            Individual Task Streaks
          </h3>
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
            Unscheduled & rest days do not break streaks
          </span>
        </div>

        {individualTaskStreaks.length === 0 ? (
          <div className="empty-state-box" style={{ padding: '20px' }}>
            <p className="empty-state-title" style={{ fontSize: '0.95rem' }}>No recurring tasks scheduled</p>
            <p className="empty-state-desc" style={{ fontSize: '0.82rem' }}>
              Add habits to your schedule to track per-task streaks.
            </p>
          </div>
        ) : (
          <div className="task-streaks-grid">
            {individualTaskStreaks.map(({ task, currentStreak, bestStreak, completedCount }) => {
              const cat = allCategories[task.category] || CATEGORIES.personal;
              return (
                <div key={task.id} className="task-streak-row">
                  <div className="task-streak-info">
                    <span aria-hidden="true">{cat.icon}</span>
                    <span className="task-streak-title">{task.title}</span>
                  </div>
                  <div className="task-streak-metrics font-mono">
                    <span className={`badge-pill ${currentStreak > 0 ? 'task-streak-active' : ''}`}>
                      <Flame size={12} color={currentStreak > 0 ? 'var(--coral)' : 'currentColor'} />
                      <span>{currentStreak}d</span>
                    </span>
                    <span className="task-streak-best">Best: {bestStreak}d • {completedCount}x</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
