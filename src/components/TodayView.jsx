import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  Plus,
  RotateCcw,
  Flame,
  Trophy,
  ListTodo,
  SlidersHorizontal,
  Coffee,
  Timer,
  Target,
  Trash2,
  Check,
  Clock,
  BookOpen,
  Search,
} from 'lucide-react';
import { useHabitix } from '../context/useHabitix';
import DaySelector from './DaySelector';
import ProgressBar from './ProgressBar';
import TaskCard from './TaskCard';
import AddTaskModal from './AddTaskModal';
import EditTimetableModal from './EditTimetableModal';
import FocusTimerModal from './FocusTimerModal';
import WeeklyGoalModal from './WeeklyGoalModal';
import DeadlineModal from './DeadlineModal';
import ResetConfirmModal from './ResetConfirmModal';
import { DAY_KEYS } from '../data/timetable';
import { formatShortDate, getDayIndex, getTodayISO, parseISODate } from '../utils/dateUtils';
import { getNowAndNextTasks, detectTimeConflicts } from '../utils/timeUtils';

function getDeadlineBadge(dueDateStr, todayStr) {
  const due = parseISODate(dueDateStr);
  const today = parseISODate(todayStr);
  const diffDays = Math.round((due - today) / 86400000);
  if (diffDays < 0) return { text: `${Math.abs(diffDays)}d overdue`, urgent: true };
  if (diffDays === 0) return { text: 'Due Today', urgent: true };
  if (diffDays === 1) return { text: 'Tomorrow', urgent: true };
  return { text: `In ${diffDays}d`, urgent: false };
}

export default function TodayView() {
  const {
    selectedDate,
    currentDayTasks,
    currentDayCompletedIds,
    currentDayCompletedSubtasks,
    currentDayTaskStreaks,
    isCurrentDayRestDay,
    currentDayFocusMinutes,
    allCategories,
    weeklyGoalProgress,
    deadlines,
    streakThreshold,
    customTimetable,
    streakStats,
    toggleTask,
    toggleSubtask,
    toggleRestDay,
    logFocusMinutes,
    resetCurrentDay,
    addCustomTask,
    updateCustomTask,
    deleteCustomTask,
    addTimetableTaskToDays,
    updateTimetableTask,
    deleteTimetableTask,
    addWeeklyGoal,
    deleteWeeklyGoal,
    toggleWeeklyGoalToday,
    addDeadline,
    toggleDeadline,
    deleteDeadline,
    openTimetableEditor,
  } = useHabitix();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCustomTask, setEditingCustomTask] = useState(null);
  const [editingTimetableTask, setEditingTimetableTask] = useState(null);
  const [timerTask, setTimerTask] = useState(null);
  const [isWeeklyGoalModalOpen, setIsWeeklyGoalModalOpen] = useState(false);
  const [isDeadlineModalOpen, setIsDeadlineModalOpen] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [nowClock, setNowClock] = useState(() => new Date());

  const todayISO = getTodayISO();
  const isTodaySelected = selectedDate === todayISO;
  const currentDayKey = DAY_KEYS[getDayIndex(selectedDate)] || 'monday';

  // Refresh "Now / Up Next" clock every 60 seconds when viewing Today
  useEffect(() => {
    if (!isTodaySelected) return undefined;
    const interval = setInterval(() => setNowClock(new Date()), 60000);
    return () => clearInterval(interval);
  }, [isTodaySelected]);

  const completedSet = useMemo(
    () => new Set(currentDayCompletedIds),
    [currentDayCompletedIds]
  );

  const { nowTask, nextTask } = useMemo(() => {
    if (!isTodaySelected || currentDayTasks.length === 0) {
      return { nowTask: null, nextTask: null };
    }
    return getNowAndNextTasks(currentDayTasks, completedSet, nowClock);
  }, [isTodaySelected, currentDayTasks, completedSet, nowClock]);

  const { conflictingIds } = useMemo(
    () => detectTimeConflicts(currentDayTasks),
    [currentDayTasks]
  );

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return currentDayTasks.filter((task) => {
      const done = completedSet.has(task.id);
      if (statusFilter === 'pending' && done) return false;
      if (statusFilter === 'done' && !done) return false;
      if (categoryFilter !== 'all' && (task.category || 'personal') !== categoryFilter) {
        return false;
      }
      if (q && !task.title.toLowerCase().includes(q) && !(task.notes || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [currentDayTasks, completedSet, statusFilter, categoryFilter, searchQuery]);

  const handleOpenAddModal = useCallback(() => {
    setEditingCustomTask(null);
    setIsAddModalOpen(true);
  }, []);

  const handleEditTask = useCallback(
    (task) => {
      if (task.isCustom) {
        setEditingCustomTask(task);
        setIsAddModalOpen(true);
      } else {
        setEditingTimetableTask({ ...task, dayKey: currentDayKey });
      }
    },
    [currentDayKey]
  );

  const handleDeleteTask = useCallback(
    (task) => {
      if (task.isCustom) {
        deleteCustomTask(task.id);
      } else {
        deleteTimetableTask(currentDayKey, task.id, 'single');
      }
    },
    [currentDayKey, deleteCustomTask, deleteTimetableTask]
  );

  const handleSaveCustomTask = useCallback(
    (taskData, scope = 'single') => {
      if (editingCustomTask) {
        updateCustomTask(editingCustomTask.id, taskData, scope);
      } else {
        addCustomTask(taskData);
      }
    },
    [editingCustomTask, updateCustomTask, addCustomTask]
  );

  const handleSaveTimetableTask = useCallback(
    ({ dayKey, taskId, scope, taskData }) => {
      if (taskId) {
        updateTimetableTask(dayKey, taskId, taskData, scope);
      }
    },
    [updateTimetableTask]
  );

  const handleTimerFinish = useCallback(
    (minutes, autoComplete) => {
      if (timerTask) {
        logFocusMinutes(minutes, autoComplete ? timerTask.id : null);
      }
    },
    [timerTask, logFocusMinutes]
  );

  // Group today's category stats
  const categoryStats = useMemo(() => {
    const stats = {};

    currentDayTasks.forEach((task) => {
      const catKey = task.category || 'personal';
      if (!stats[catKey]) {
        stats[catKey] = { total: 0, completed: 0 };
      }
      stats[catKey].total += 1;
      if (completedSet.has(task.id)) {
        stats[catKey].completed += 1;
      }
    });

    return stats;
  }, [currentDayTasks, completedSet]);

  return (
    <div className="today-view-wrapper">
      <DaySelector />

      {/* Compact Mobile Streak Strip (visible on < 860px screens) */}
      <div className="card mobile-streak-strip" aria-label="Streak Summary">
        <div className="mobile-streak-stat">
          <Flame size={16} color="var(--coral)" />
          <span className="mobile-streak-label">Streak:</span>
          <strong className="font-mono">{streakStats.currentStreak}d</strong>
        </div>
        <div className="mobile-streak-divider" aria-hidden="true" />
        <div className="mobile-streak-stat">
          <Trophy size={15} color="var(--yellow)" />
          <span className="mobile-streak-label">Best:</span>
          <strong className="font-mono">{streakStats.bestStreak}d</strong>
        </div>
        {currentDayFocusMinutes > 0 ? (
          <div className="mobile-streak-target font-mono">{currentDayFocusMinutes}m focus</div>
        ) : (
          <div className="mobile-streak-target">≥ {streakThreshold}% target</div>
        )}
      </div>

      <div className="today-dashboard-grid">
        {/* Main Routine & Checklist Column */}
        <div className="tasks-main-column">
          <ProgressBar />

          {/* Now / Up Next Live Banner */}
          {isTodaySelected && (nowTask || nextTask) && !isCurrentDayRestDay && (
            <div className="card now-next-banner">
              <div className="now-next-info">
                <span
                  className="badge-pill"
                  style={{
                    backgroundColor: nowTask ? 'var(--teal)' : 'var(--yellow)',
                    color: nowTask ? '#FFFFFF' : '#1E293B',
                    borderColor: 'transparent',
                  }}
                >
                  <Clock size={11} />
                  <span>{nowTask ? 'Happening Now' : 'Up Next'}</span>
                </span>
                <div className="now-next-title">
                  {(nowTask || nextTask).title}
                </div>
                <div className="now-next-time font-mono">
                  {(nowTask || nextTask).time}
                </div>
              </div>

              <button
                type="button"
                className="btn-primary toolbar-action-btn"
                onClick={() => setTimerTask(nowTask || nextTask)}
                title="Start Focus Timer"
              >
                <Timer size={15} />
                <span>Focus</span>
              </button>
            </div>
          )}

          {/* Routine Toolbar */}
          <div className="tasks-toolbar">
            <h3 className="tasks-section-title">
              <ListTodo size={20} />
              <span>Timetable & Habits</span>
            </h3>

            <div className="tasks-actions-group">
              <button
                type="button"
                className="btn-secondary toolbar-action-btn"
                onClick={() => openTimetableEditor('today')}
                title="Customize weekly timetable (All Week, Mon–Fri, or per day)"
              >
                <SlidersHorizontal size={14} />
                <span>Edit Schedule</span>
              </button>

              <button
                type="button"
                className={`${isCurrentDayRestDay ? 'btn-yellow' : 'btn-secondary'} toolbar-action-btn`}
                onClick={toggleRestDay}
                title="Mark this day as a Rest Day so streaks are protected"
              >
                <Coffee size={14} />
                <span>{isCurrentDayRestDay ? 'Rest Day' : 'Rest'}</span>
              </button>

              <button
                type="button"
                className="btn-secondary toolbar-action-btn"
                onClick={() => setIsResetConfirmOpen(true)}
                title="Reset checkmarks for this day only"
              >
                <RotateCcw size={14} />
                <span>Reset Day</span>
              </button>

              <button
                type="button"
                className="btn-primary toolbar-action-btn"
                onClick={handleOpenAddModal}
              >
                <Plus size={16} strokeWidth={2.5} />
                <span>Add Task</span>
              </button>
            </div>
          </div>

          {/* Filter & Search Bar (shown when tasks exist) */}
          {currentDayTasks.length > 0 && (
            <div className="today-filter-bar" aria-label="Filter daily tasks">
              <div className="filter-pills-group" role="group" aria-label="Completion status filter">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'pending', label: 'Pending' },
                  { id: 'done', label: 'Done' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`filter-pill-btn ${statusFilter === opt.id ? 'active' : ''}`}
                    onClick={() => setStatusFilter(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="filter-inputs-group">
                <select
                  className="form-select filter-category-select"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="Filter by category"
                >
                  <option value="all">All Categories</option>
                  {Object.values(allCategories).map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.icon} {cat.label}
                    </option>
                  ))}
                </select>

                <div className="filter-search-wrapper">
                  <Search size={14} className="filter-search-icon" aria-hidden="true" />
                  <input
                    type="search"
                    className="form-input filter-search-input"
                    placeholder="Search tasks..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Search tasks"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Checklist Items */}
          <div className="tasks-list" role="list" aria-label="Daily Routine Checklist">
            {currentDayTasks.length === 0 ? (
              <div className="empty-state-box">
                <p className="empty-state-title">No tasks scheduled yet</p>
                <p className="empty-state-desc" style={{ marginBottom: '14px' }}>
                  Start building your routine by adding tasks for this date, weekdays, or the whole week.
                </p>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleOpenAddModal}
                    style={{ fontSize: '0.88rem', padding: '8px 18px' }}
                  >
                    <Plus size={16} strokeWidth={2.5} />
                    <span>Add Your First Task</span>
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => openTimetableEditor('today')}
                    style={{ fontSize: '0.88rem', padding: '8px 18px' }}
                  >
                    <SlidersHorizontal size={16} />
                    <span>Edit Schedule</span>
                  </button>
                </div>
              </div>
            ) : filteredTasks.length === 0 ? (
              <div className="empty-state-box" style={{ padding: '24px' }}>
                <p className="empty-state-title" style={{ fontSize: '0.95rem' }}>No matching tasks</p>
                <p className="empty-state-desc" style={{ marginBottom: '12px' }}>Try clearing the search or category filter.</p>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setStatusFilter('all');
                    setCategoryFilter('all');
                    setSearchQuery('');
                  }}
                  style={{ fontSize: '0.84rem', padding: '6px 14px' }}
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              filteredTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  isCompleted={completedSet.has(task.id)}
                  isCurrent={nowTask?.id === task.id}
                  hasConflict={conflictingIds.has(task.id)}
                  streak={currentDayTaskStreaks[task.id]?.currentStreak || 0}
                  categoriesMap={allCategories}
                  completedSubtaskIds={currentDayCompletedSubtasks}
                  onToggle={toggleTask}
                  onToggleSubtask={toggleSubtask}
                  onStartTimer={setTimerTask}
                  onEdit={handleEditTask}
                  onDelete={handleDeleteTask}
                />
              ))
            )}
          </div>
        </div>

        {/* Desktop Sidebar / Motivating Insights */}
        <aside className="today-sidebar-column" aria-label="Streak, Goals, and Category Insights">
          {/* Streak Overview Card */}
          <div className="card streak-card desktop-streak-card">
            <div className="streak-card-inner">
              <div>
                <span className="badge-pill" style={{ backgroundColor: 'var(--yellow-light)', color: 'var(--text-primary)', marginBottom: '8px' }}>
                  <Flame size={12} color="var(--coral)" />
                  Streak System
                </span>
                <div style={{ fontSize: '0.85rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                  Current Streak
                </div>
                <div className="streak-number-giant font-mono">
                  {streakStats.currentStreak} <span style={{ fontSize: '1rem', fontWeight: 700 }}>DAYS</span>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                  Best Record
                </div>
                <div className="font-mono" style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--text-primary)' }}>
                  <Trophy size={16} style={{ display: 'inline', verticalAlign: '-2px', marginRight: '4px', color: 'var(--yellow)' }} />
                  {streakStats.bestStreak}
                </div>
              </div>
            </div>

            <div style={{ marginTop: '12px', fontSize: '0.78rem', color: 'var(--text-secondary)', borderTop: '1px solid var(--border-neutral)', paddingTop: '8px' }}>
              ⚡ Maintain <strong style={{ color: 'var(--text-primary)' }}>≥ {streakThreshold}%</strong> daily completion to keep your streak going!
              {currentDayFocusMinutes > 0 && (
                <div className="font-mono" style={{ marginTop: '4px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  ⏱️ Focus logged today: {currentDayFocusMinutes}m
                </div>
              )}
            </div>
          </div>

          {/* Student Planner: Deadlines & Exams Card */}
          <div className="card category-breakdown-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <h4 style={{ fontSize: '0.88rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <BookOpen size={15} color="var(--coral)" />
                <span>Deadlines &amp; Exams</span>
              </h4>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setIsDeadlineModalOpen(true)}
                style={{ minHeight: '30px', padding: '3px 8px', fontSize: '0.74rem' }}
              >
                <Plus size={13} />
                <span>Add</span>
              </button>
            </div>

            <div className="category-list">
              {deadlines.length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Track upcoming exams, labs, and project due dates.
                </div>
              ) : (
                deadlines.map((dl) => {
                  const badge = getDeadlineBadge(dl.dueDate, todayISO);
                  const typeIcon = dl.type === 'exam' ? '🎓' : dl.type === 'project' ? '🚀' : '📝';
                  return (
                    <div key={dl.id} className={`deadline-item ${dl.completed ? 'done' : ''}`}>
                      <button
                        type="button"
                        className={`weekly-goal-check ${dl.completed ? 'checked' : ''}`}
                        onClick={() => toggleDeadline(dl.id)}
                        aria-label={`Mark ${dl.title} as ${dl.completed ? 'pending' : 'completed'}`}
                      >
                        {dl.completed && <Check size={13} strokeWidth={3} />}
                      </button>
                      <div className="deadline-info">
                        <div className="deadline-title">
                          <span aria-hidden="true">{typeIcon} </span>
                          {dl.title}
                        </div>
                        <div className="deadline-meta font-mono">
                          {dl.course && <span>{dl.course} • </span>}
                          <span>{formatShortDate(dl.dueDate)}</span>
                        </div>
                      </div>
                      <span
                        className={`badge-pill font-mono ${badge.urgent && !dl.completed ? 'deadline-urgent-pill' : ''}`}
                        style={{ fontSize: '0.66rem', padding: '2px 7px' }}
                      >
                        {dl.completed ? 'Done' : badge.text}
                      </span>
                      <button
                        type="button"
                        className="subtask-remove-btn"
                        onClick={() => deleteDeadline(dl.id)}
                        aria-label={`Delete deadline ${dl.title}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Flexible Weekly Goals Card */}
          <div className="card category-breakdown-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <h4 style={{ fontSize: '0.88rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Target size={15} color="var(--teal)" />
                <span>Weekly Goals</span>
              </h4>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setIsWeeklyGoalModalOpen(true)}
                style={{ minHeight: '30px', padding: '3px 8px', fontSize: '0.74rem' }}
              >
                <Plus size={13} />
                <span>Goal</span>
              </button>
            </div>

            <div className="category-list">
              {weeklyGoalProgress.length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Add flexible goals (e.g. Read 3x/week).
                </div>
              ) : (
                weeklyGoalProgress.map((goal) => {
                  const cat = allCategories[goal.category] || allCategories.personal;
                  return (
                    <div key={goal.id} className="weekly-goal-item">
                      <div className="weekly-goal-top">
                        <button
                          type="button"
                          className={`weekly-goal-check ${goal.doneOnSelectedDate ? 'checked' : ''}`}
                          onClick={() => toggleWeeklyGoalToday(goal.id)}
                          title={goal.doneOnSelectedDate ? 'Unmark for this day' : 'Log completion for this day'}
                          aria-label={`Log ${goal.title} for today`}
                        >
                          {goal.doneOnSelectedDate && <Check size={13} strokeWidth={3} />}
                        </button>
                        <span className="weekly-goal-title">
                          <span aria-hidden="true">{cat?.icon} </span>
                          {goal.title}
                        </span>
                        <span className="font-mono weekly-goal-ratio">
                          {goal.completedCount}/{goal.targetPerWeek}
                        </span>
                        <button
                          type="button"
                          className="subtask-remove-btn"
                          onClick={() => deleteWeeklyGoal(goal.id)}
                          aria-label={`Delete weekly goal ${goal.title}`}
                          title="Delete weekly goal"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <div className="progress-bar-container" style={{ height: '7px', marginBottom: 0 }}>
                        <div
                          className="progress-bar-fill"
                          style={{
                            width: `${goal.percentage}%`,
                            backgroundColor: goal.achieved ? 'var(--yellow)' : 'var(--teal)',
                          }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Category Breakdown Card */}
          <div className="card category-breakdown-card">
            <h4 style={{ fontSize: '0.88rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Daily Focus Breakdown
            </h4>

            <div className="category-list">
              {Object.keys(categoryStats).length === 0 ? (
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  No tasks scheduled for this day.
                </div>
              ) : (
                Object.keys(categoryStats).map((catKey) => {
                  const conf = allCategories[catKey] || allCategories.personal;
                  const { completed, total } = categoryStats[catKey];
                  const isAllDone = total > 0 && completed === total;

                  return (
                    <div key={catKey} className="category-stat-row">
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
                        <span aria-hidden="true">{conf.icon}</span>
                        <span>{conf.label}</span>
                      </span>

                      <span className="font-mono" style={{ fontWeight: 800, color: isAllDone ? 'var(--teal)' : 'var(--text-primary)' }}>
                        {completed} / {total}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Add / Edit Task Modal */}
      <AddTaskModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSave={handleSaveCustomTask}
        onSaveRecurring={addTimetableTaskToDays}
        initialData={editingCustomTask}
        selectedDate={selectedDate}
      />

      {/* Edit Recurring Timetable Task Modal */}
      <EditTimetableModal
        isOpen={Boolean(editingTimetableTask)}
        onClose={() => setEditingTimetableTask(null)}
        onSave={handleSaveTimetableTask}
        onDeleteGroup={(dayKey, taskId) => deleteTimetableTask(dayKey, taskId, 'group')}
        initialData={editingTimetableTask}
        defaultDayKey={currentDayKey}
        customTimetable={customTimetable}
      />

      {/* Focus / Pomodoro Timer Modal */}
      <FocusTimerModal
        isOpen={Boolean(timerTask)}
        task={timerTask}
        onClose={() => setTimerTask(null)}
        onFinish={handleTimerFinish}
      />

      {/* Weekly Goal Modal */}
      <WeeklyGoalModal
        isOpen={isWeeklyGoalModalOpen}
        onClose={() => setIsWeeklyGoalModalOpen(false)}
        onSave={addWeeklyGoal}
      />

      {/* Student Deadlines & Exams Modal */}
      <DeadlineModal
        isOpen={isDeadlineModalOpen}
        onClose={() => setIsDeadlineModalOpen(false)}
        onSave={addDeadline}
      />

      {/* Reset Day Confirmation Modal */}
      <ResetConfirmModal
        isOpen={isResetConfirmOpen}
        onClose={() => setIsResetConfirmOpen(false)}
        onConfirm={resetCurrentDay}
        title="Reset Selected Day?"
        message={`Are you sure you want to uncheck all tasks for ${formatShortDate(selectedDate)}? Only this date will be reset; other days will not be affected.`}
        confirmButtonText="Reset This Day"
        isDestructive={false}
      />
    </div>
  );
}
