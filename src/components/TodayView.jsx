import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Coffee,
  Timer,
  Target,
  Trash2,
  Check,
  Clock,
  BookOpen,
  Search,
  ChevronDown,
  ChevronRight,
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
import { getNowAndNextTasks, detectTimeConflicts, parseTimeToMinutes } from '../utils/timeUtils';

function getDeadlineBadge(dueDateStr, todayStr) {
  const due = parseISODate(dueDateStr);
  const today = parseISODate(todayStr);
  const diffDays = Math.round((due - today) / 86400000);
  if (diffDays < 0) return { text: `${Math.abs(diffDays)}d overdue`, urgent: true };
  if (diffDays === 0) return { text: 'Due Today', urgent: true };
  if (diffDays === 1) return { text: 'Tomorrow', urgent: true };
  return { text: `In ${diffDays}d`, urgent: false };
}

function getTimeBucketKey(task) {
  const mins = parseTimeToMinutes(task?.startTime || task?.time);
  if (mins === null) return 'deep_work';
  if (mins < 720) return 'morning';
  if (mins >= 1020) return 'evening';
  return 'deep_work';
}

const TIME_GROUPS = [
  { key: 'morning', label: 'MORNING RITUALS' },
  { key: 'deep_work', label: 'DEEP WORK' },
  { key: 'evening', label: 'EVENING WIND-DOWN' },
];

export default function TodayView() {
  const {
    selectedDate,
    currentDayTasks,
    currentDayCompletedIds,
    currentDayCompletedSubtasks,
    currentDayTaskCounts,
    currentDayTaskStreaks,
    isCurrentDayRestDay,
    allCategories,
    weeklyGoalProgress,
    deadlines,
    customTimetable,
    toggleTask,
    incrementTaskCount,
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
    openQuickAdd,
  } = useHabitix();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCustomTask, setEditingCustomTask] = useState(null);
  const [editingTimetableTask, setEditingTimetableTask] = useState(null);
  const [timerTask, setTimerTask] = useState(null);
  const [isWeeklyGoalModalOpen, setIsWeeklyGoalModalOpen] = useState(false);
  const [isDeadlineModalOpen, setIsDeadlineModalOpen] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isFiltersVisible, setIsFiltersVisible] = useState(false);
  const [isCompletedOpen, setIsCompletedOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [nowClock, setNowClock] = useState(() => new Date());

  const todayISO = getTodayISO();
  const isTodaySelected = selectedDate === todayISO;
  const currentDayKey = DAY_KEYS[getDayIndex(selectedDate)] || 'monday';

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

  const activeTasks = useMemo(
    () => filteredTasks.filter((t) => !completedSet.has(t.id)),
    [filteredTasks, completedSet]
  );

  const completedTasks = useMemo(
    () => filteredTasks.filter((t) => completedSet.has(t.id)),
    [filteredTasks, completedSet]
  );

  const groupedActive = useMemo(() => {
    const groups = { morning: [], deep_work: [], evening: [] };
    activeTasks.forEach((task) => {
      groups[getTimeBucketKey(task)].push(task);
    });
    return TIME_GROUPS
      .map((g) => ({ ...g, tasks: groups[g.key] }))
      .filter((g) => g.tasks.length > 0);
  }, [activeTasks]);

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

  const renderTaskCard = (task) => (
    <TaskCard
      key={task.id}
      task={task}
      isCompleted={completedSet.has(task.id)}
      isCurrent={nowTask?.id === task.id}
      hasConflict={conflictingIds.has(task.id)}
      streak={currentDayTaskStreaks[task.id]?.currentStreak || 0}
      taskCount={currentDayTaskCounts[task.id]}
      categoriesMap={allCategories}
      completedSubtaskIds={currentDayCompletedSubtasks}
      onToggle={toggleTask}
      onIncrementCount={incrementTaskCount}
      onToggleSubtask={toggleSubtask}
      onStartTimer={setTimerTask}
      onEdit={handleEditTask}
      onDelete={handleDeleteTask}
    />
  );

  return (
    <div className="today-view-wrapper">
      <DaySelector />
      <ProgressBar />

      {/* Live Now / Up Next Instrument Strip */}
      {isTodaySelected && (nowTask || nextTask) && !isCurrentDayRestDay && (
        <div className="card now-next-banner">
          <div className="now-next-info">
            <span className={`now-pill-tag ${nowTask ? 'is-now' : 'is-next'}`}>
              <Clock size={10} />
              <span>{nowTask ? 'HAPPENING NOW' : 'UP NEXT'}</span>
            </span>
            <div className="now-next-title">{(nowTask || nextTask).title}</div>
            <div className="now-next-time font-mono">{(nowTask || nextTask).time}</div>
          </div>

          <button
            type="button"
            className="btn-primary now-focus-btn"
            onClick={() => setTimerTask(nowTask || nextTask)}
            title="Launch Focus Timer"
          >
            <Timer size={14} />
            <span>Focus</span>
          </button>
        </div>
      )}

      {/* Command Toolbar */}
      <div className="tasks-toolbar">
        <span className="eyebrow-label">DAILY RITUALS</span>

        <div className="tasks-actions-group">
          {currentDayTasks.length > 0 && (
            <button
              type="button"
              className={`btn-secondary compact-tool-btn ${isFiltersVisible ? 'is-active' : ''}`}
              onClick={() => setIsFiltersVisible((v) => !v)}
              title="Filter & Search rituals"
              aria-expanded={isFiltersVisible}
            >
              <Search size={13} />
              <span>Filter</span>
            </button>
          )}

          <button
            type="button"
            className={`${isCurrentDayRestDay ? 'btn-yellow' : 'btn-secondary'} compact-tool-btn`}
            onClick={toggleRestDay}
            title="Protect streak on Rest Day"
          >
            <Coffee size={13} />
            <span>{isCurrentDayRestDay ? 'Rest Day' : 'Rest'}</span>
          </button>

          <button
            type="button"
            className="btn-secondary compact-tool-btn"
            onClick={() => openTimetableEditor('today')}
            title="Edit weekly timetable"
          >
            <SlidersHorizontal size={13} />
            <span>Schedule</span>
          </button>

          {currentDayCompletedIds.length > 0 && (
            <button
              type="button"
              className="btn-secondary compact-tool-btn"
              onClick={() => setIsResetConfirmOpen(true)}
              title="Reset today's completions"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Filter & Search Bar */}
      {currentDayTasks.length > 0 && isFiltersVisible && (
        <div className="today-filter-bar" aria-label="Filter daily tasks">
          <div className="filter-pills-group" role="group" aria-label="Completion status filter">
            {[
              { id: 'all', label: 'All' },
              { id: 'pending', label: 'Active' },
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
              <Search size={13} className="filter-search-icon" aria-hidden="true" />
              <input
                type="search"
                className="form-input filter-search-input"
                placeholder="Search rituals..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search rituals"
              />
            </div>
          </div>
        </div>
      )}

      {/* Time-Grouped Active Habits List */}
      <div className="tasks-list" role="list" aria-label="Daily Rituals">
        {currentDayTasks.length === 0 ? (
          <div className="empty-state-box">
            <p className="empty-state-title">Ready for a clean slate</p>
            <p className="empty-state-desc" style={{ marginBottom: '14px' }}>
              Add your first binary check-off or quantitative habit for today or all week.
            </p>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-primary"
                onClick={openQuickAdd}
                style={{ fontSize: '0.86rem', padding: '8px 16px' }}
              >
                <Plus size={15} strokeWidth={2.5} />
                <span>Add New Ritual</span>
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => openTimetableEditor('today')}
                style={{ fontSize: '0.86rem', padding: '8px 16px' }}
              >
                <SlidersHorizontal size={15} />
                <span>Edit Schedule</span>
              </button>
            </div>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="empty-state-box" style={{ padding: '22px' }}>
            <p className="empty-state-title" style={{ fontSize: '0.92rem' }}>No matching rituals</p>
            <p className="empty-state-desc" style={{ marginBottom: '12px' }}>Try adjusting your search or filter.</p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setStatusFilter('all');
                setCategoryFilter('all');
                setSearchQuery('');
              }}
              style={{ fontSize: '0.82rem', padding: '6px 14px' }}
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <>
            {groupedActive.map((group) => (
              <div key={group.key} className="ritual-group-block">
                <div className="ritual-group-header">
                  <span className="eyebrow-label">{group.label}</span>
                  <span className="eyebrow-label font-mono">{group.tasks.length}</span>
                </div>
                <div className="ritual-group-cards">
                  {group.tasks.map(renderTaskCard)}
                </div>
              </div>
            ))}

            {/* Collapsible Completed Drawer */}
            {completedTasks.length > 0 && (
              <div className="completed-drawer-section">
                <button
                  type="button"
                  className="completed-drawer-toggle"
                  onClick={() => setIsCompletedOpen((o) => !o)}
                  aria-expanded={isCompletedOpen}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    {isCompletedOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    <span className="eyebrow-label" style={{ color: 'var(--text-primary)' }}>
                      Completed ({completedTasks.length})
                    </span>
                  </span>
                  <span className="eyebrow-label font-mono" style={{ color: 'var(--accent-mint)' }}>
                    {isCompletedOpen ? 'HIDE' : 'VIEW'}
                  </span>
                </button>

                {isCompletedOpen && (
                  <div className="completed-drawer-list">
                    {completedTasks.map(renderTaskCard)}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Compact Secondary Bento Widgets: Deadlines & Weekly Targets */}
      <div className="secondary-widgets-stack">
        {/* Deadlines & Exams */}
        <div className="card compact-widget-card">
          <div className="widget-header-row">
            <span className="eyebrow-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <BookOpen size={12} color="var(--accent-coral)" />
              <span>DEADLINES &amp; EXAMS</span>
            </span>
            <button
              type="button"
              className="btn-secondary compact-tool-btn"
              onClick={() => setIsDeadlineModalOpen(true)}
            >
              <Plus size={12} />
              <span>Add</span>
            </button>
          </div>

          {deadlines.length === 0 ? (
            <p className="widget-empty-hint">Track upcoming exams, labs, or project milestones.</p>
          ) : (
            <div className="weekly-goals-mini-list" style={{ marginTop: '10px' }}>
              {deadlines.map((dl) => {
                const badge = getDeadlineBadge(dl.dueDate, todayISO);
                return (
                  <div key={dl.id} className={`weekly-goal-item ${dl.completed ? 'is-completed' : ''}`}>
                    <div className="weekly-goal-top">
                      <button
                        type="button"
                        className={`weekly-goal-check ${dl.completed ? 'checked' : ''}`}
                        onClick={() => toggleDeadline(dl.id)}
                        aria-label={`Mark ${dl.title} ${dl.completed ? 'pending' : 'complete'}`}
                      >
                        {dl.completed && <Check size={12} strokeWidth={3} />}
                      </button>

                      <span className="weekly-goal-title" style={{ textDecoration: dl.completed ? 'line-through' : 'none' }}>
                        {dl.course ? `${dl.course}: ` : ''}{dl.title}
                      </span>

                      <span
                        className="font-mono deadline-chip"
                        style={{
                          backgroundColor: badge.urgent && !dl.completed ? 'var(--accent-coral-soft)' : 'var(--accent-amber-soft)',
                          color: badge.urgent && !dl.completed ? 'var(--accent-coral)' : 'var(--accent-amber)',
                        }}
                      >
                        {badge.text}
                      </span>

                      <button
                        type="button"
                        className="subtask-remove-btn"
                        onClick={() => deleteDeadline(dl.id)}
                        aria-label={`Delete ${dl.title}`}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Flexible Weekly Targets */}
        <div className="card compact-widget-card">
          <div className="widget-header-row">
            <span className="eyebrow-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Target size={12} color="var(--accent-mint)" />
              <span>WEEKLY TARGETS</span>
            </span>
            <button
              type="button"
              className="btn-secondary compact-tool-btn"
              onClick={() => setIsWeeklyGoalModalOpen(true)}
            >
              <Plus size={12} />
              <span>Goal</span>
            </button>
          </div>

          {weeklyGoalProgress.length === 0 ? (
            <p className="widget-empty-hint">Set flexible weekly targets like “Workout 4x / week”.</p>
          ) : (
            <div className="weekly-goals-mini-list" style={{ marginTop: '10px' }}>
              {weeklyGoalProgress.map((goal) => {
                const cat = allCategories[goal.category] || allCategories.personal;
                return (
                  <div key={goal.id} className="weekly-goal-item">
                    <div className="weekly-goal-top">
                      <button
                        type="button"
                        className={`weekly-goal-check ${goal.completedToday ? 'checked' : ''}`}
                        onClick={() => toggleWeeklyGoalToday(goal.id)}
                        aria-label={`Log ${goal.title} for ${formatShortDate(selectedDate)}`}
                      >
                        {goal.completedToday && <Check size={12} strokeWidth={3} />}
                      </button>
                      <span className="weekly-goal-title">
                        <span aria-hidden="true">{cat?.icon} </span>
                        {goal.title}
                      </span>
                      <span className="font-mono weekly-goal-ratio">
                        {goal.completedCount}/{goal.targetPerWeek}x
                      </span>
                      <button
                        type="button"
                        className="subtask-remove-btn"
                        onClick={() => deleteWeeklyGoal(goal.id)}
                        aria-label={`Delete ${goal.title}`}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <div className="quant-mini-bar">
                      <div
                        className="quant-mini-fill"
                        style={{
                          width: `${goal.percentage}%`,
                          background: goal.achieved ? 'var(--accent-amber)' : 'var(--accent-mint)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Local Editing & Focus Modals */}
      <AddTaskModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingCustomTask(null);
        }}
        onSave={handleSaveCustomTask}
        onSaveRecurring={addTimetableTaskToDays}
        initialData={editingCustomTask}
        selectedDate={selectedDate}
      />

      <EditTimetableModal
        isOpen={Boolean(editingTimetableTask)}
        onClose={() => setEditingTimetableTask(null)}
        onSave={handleSaveTimetableTask}
        initialData={editingTimetableTask}
        defaultDayKey={currentDayKey}
        customTimetable={customTimetable}
      />

      <FocusTimerModal
        isOpen={Boolean(timerTask)}
        task={timerTask}
        onClose={() => setTimerTask(null)}
        onFinish={handleTimerFinish}
      />

      <WeeklyGoalModal
        isOpen={isWeeklyGoalModalOpen}
        onClose={() => setIsWeeklyGoalModalOpen(false)}
        onSave={addWeeklyGoal}
      />

      <DeadlineModal
        isOpen={isDeadlineModalOpen}
        onClose={() => setIsDeadlineModalOpen(false)}
        onSave={addDeadline}
      />

      <ResetConfirmModal
        isOpen={isResetConfirmOpen}
        onClose={() => setIsResetConfirmOpen(false)}
        onConfirm={resetCurrentDay}
        title="Reset Day?"
        message={`Clear all completed marks for ${formatShortDate(selectedDate)}?`}
        confirmButtonText="Reset Day"
        isDestructive={false}
      />
    </div>
  );
}
