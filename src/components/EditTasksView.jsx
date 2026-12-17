import React, { useState } from 'react';
import {
  ArrowLeft,
  Plus,
  Edit2,
  Trash2,
  ChevronUp,
  ChevronDown,
  RotateCcw,
  Clock,
  GripVertical,
  Calendar,
  Link2,
  ArrowUpDown,
  Copy,
  Printer,
  AlertTriangle,
} from 'lucide-react';
import { useHabitix } from '../context/useHabitix';
import { CATEGORIES, DAY_CONFIGS, ALL_WEEK_DAYS, formatTaskTimeDisplay } from '../data/timetable';
import { getLinkedDayKeys } from '../utils/storage';
import { detectTimeConflicts } from '../utils/timeUtils';
import EditTimetableModal from './EditTimetableModal';
import CopyDayModal from './CopyDayModal';
import ResetConfirmModal from './ResetConfirmModal';

export default function EditTasksView({ onBack, returnLabel = 'Back to Settings' }) {
  const {
    customTimetable,
    allCategories,
    updateTimetableTask,
    addTimetableTaskToDays,
    deleteTimetableTask,
    clearTimetableDay,
    clearAllTimetable,
    copyDayToOtherDays,
    reorderTimetableTasks,
    sortTimetableDayByTime,
    loadSampleRoutine,
  } = useHabitix();

  const [activeDayFilter, setActiveDayFilter] = useState('all');
  const [modalState, setModalState] = useState({
    isOpen: false,
    initialData: null,
    defaultDayKey: 'monday',
    defaultDays: [...ALL_WEEK_DAYS],
  });
  const [copySourceDay, setCopySourceDay] = useState(null);
  const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false);
  const [isClearAllModalOpen, setIsClearAllModalOpen] = useState(false);
  const [draggedItem, setDraggedItem] = useState(null);

  const handleOpenAddModal = (dayKey = null) => {
    const targetDays = dayKey ? [dayKey] : [...ALL_WEEK_DAYS];
    setModalState({
      isOpen: true,
      initialData: null,
      defaultDayKey: dayKey || 'monday',
      defaultDays: targetDays,
    });
  };

  const handleOpenEditModal = (dayKey, task) => {
    setModalState({
      isOpen: true,
      initialData: { ...task, dayKey },
      defaultDayKey: dayKey,
      defaultDays: [dayKey],
    });
  };

  const handleSaveModal = ({ dayKey, dayKeys, taskId, scope, taskData }) => {
    if (taskId) {
      updateTimetableTask(dayKey, taskId, taskData, scope);
    } else {
      addTimetableTaskToDays(dayKeys || [dayKey], taskData);
    }
  };

  // Drag and drop handlers
  const handleDragStart = (e, dayKey, index) => {
    setDraggedItem({ dayKey, index });
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e, targetDayKey, targetIndex) => {
    e.preventDefault();
    if (!draggedItem || draggedItem.dayKey !== targetDayKey) {
      setDraggedItem(null);
      return;
    }
    if (draggedItem.index !== targetIndex) {
      reorderTimetableTasks(targetDayKey, draggedItem.index, targetIndex);
    }
    setDraggedItem(null);
  };

  const visibleDays = activeDayFilter === 'all'
    ? DAY_CONFIGS
    : DAY_CONFIGS.filter((d) => d.key === activeDayFilter);

  return (
    <div className="edit-tasks-view">
      {/* Top Header Row with Navigation & Actions */}
      <div className="card" style={{ marginBottom: '20px', padding: '16px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={onBack}
              title={returnLabel}
              style={{ fontSize: '0.85rem', padding: '6px 14px' }}
            >
              <ArrowLeft size={16} />
              <span>{returnLabel}</span>
            </button>
            <div>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '-0.02em' }}>
                Edit Timetable
              </h2>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                Add tasks for all week, weekdays (Mon–Fri), or separate days
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              className="btn-primary"
              onClick={() => handleOpenAddModal(activeDayFilter === 'all' ? null : activeDayFilter)}
              style={{ fontSize: '0.82rem', padding: '6px 14px' }}
              title="Add a task to All Week, Weekdays (Mon–Fri), or custom days"
            >
              <Plus size={15} strokeWidth={2.5} />
              <span>Add Task</span>
            </button>

            <button
              type="button"
              className="btn-secondary"
              onClick={() => setIsClearAllModalOpen(true)}
              style={{ fontSize: '0.82rem', padding: '6px 12px' }}
              title="Clear all days so you can build your schedule from scratch"
            >
              <Trash2 size={14} />
              <span>Clear All</span>
            </button>

            <button
              type="button"
              className="btn-secondary no-print"
              onClick={() => window.print()}
              style={{ fontSize: '0.82rem', padding: '6px 12px' }}
              title="Print weekly timetable"
            >
              <Printer size={14} />
              <span>Print</span>
            </button>

            <button
              type="button"
              className="btn-secondary no-print"
              onClick={() => setIsRestoreModalOpen(true)}
              style={{ fontSize: '0.82rem', padding: '6px 12px' }}
              title="Load an optional sample student routine"
            >
              <RotateCcw size={14} />
              <span>Load Sample</span>
            </button>
          </div>
        </div>

        {/* Day Filter Strip (Mobile-friendly day tabs) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflowX: 'auto', marginTop: '16px', paddingTop: '14px', borderTop: '1px solid var(--border-neutral)' }}>
          <button
            type="button"
            className={`badge-pill ${activeDayFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '6px 14px', fontSize: '0.78rem', cursor: 'pointer' }}
            onClick={() => setActiveDayFilter('all')}
          >
            All Days
          </button>
          {DAY_CONFIGS.map((day) => (
            <button
              key={day.key}
              type="button"
              className={`badge-pill ${activeDayFilter === day.key ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '6px 12px', fontSize: '0.78rem', cursor: 'pointer', whiteSpace: 'nowrap' }}
              onClick={() => setActiveDayFilter(day.key)}
            >
              {day.short}
            </button>
          ))}
        </div>
      </div>

      {/* Day Sections: MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY, SUNDAY */}
      <div className="editable-days-container" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {visibleDays.map((day) => {
          const tasks = customTimetable[day.key] || [];
          const { conflictingIds } = detectTimeConflicts(tasks);

          return (
            <section
              key={day.key}
              className="card day-editor-section"
              aria-label={`Edit ${day.label} Schedule`}
              style={{ padding: '20px' }}
            >
              {/* Day Section Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '16px', borderBottom: '2px solid var(--border-dark)', paddingBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <Calendar size={18} color="var(--primary-dark)" />
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.02em' }}>
                    {day.label}
                  </h3>
                  <span
                    className="badge-pill font-mono"
                    style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-secondary)' }}
                  >
                    {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
                  </span>
                  {conflictingIds.size > 0 && (
                    <span
                      className="badge-pill"
                      style={{ backgroundColor: 'var(--coral-light)', color: 'var(--coral)' }}
                      title="Some tasks on this day have overlapping times"
                    >
                      <AlertTriangle size={11} />
                      <span>Time Overlap</span>
                    </span>
                  )}
                </div>

                <div className="no-print" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  {tasks.length > 0 && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setCopySourceDay(day.key)}
                      style={{ fontSize: '0.78rem', padding: '6px 10px' }}
                      aria-label={`Copy ${day.label} schedule to other days`}
                      title={`Copy ${day.label} tasks to other days`}
                    >
                      <Copy size={14} />
                      <span>Copy Day</span>
                    </button>
                  )}

                  {tasks.length > 1 && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => sortTimetableDayByTime(day.key)}
                      style={{ fontSize: '0.78rem', padding: '6px 10px' }}
                      aria-label={`Sort ${day.label} tasks by time`}
                      title="Sort tasks chronologically by start time"
                    >
                      <ArrowUpDown size={14} />
                      <span>Sort by Time</span>
                    </button>
                  )}

                  {tasks.length > 0 && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => clearTimetableDay(day.key)}
                      style={{ fontSize: '0.78rem', padding: '6px 10px' }}
                      aria-label={`Clear all tasks for ${day.label}`}
                      title={`Remove all tasks from ${day.label}`}
                    >
                      <Trash2 size={14} />
                      <span>Clear Day</span>
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => handleOpenAddModal(day.key)}
                    style={{ fontSize: '0.82rem', padding: '6px 14px' }}
                    aria-label={`Add task to ${day.label}`}
                  >
                    <Plus size={15} strokeWidth={2.5} />
                    <span>Add Task</span>
                  </button>
                </div>
              </div>

              {/* Tasks List for this day */}
              {tasks.length === 0 ? (
                <div className="empty-state-box" style={{ padding: '24px' }}>
                  <p className="empty-state-title" style={{ fontSize: '0.95rem' }}>No tasks scheduled for {day.label}</p>
                  <p className="empty-state-desc" style={{ fontSize: '0.82rem' }}>
                    Click "+ Add Task" to schedule routines for this day.
                  </p>
                </div>
              ) : (
                <div
                  className="day-tasks-editor-list"
                  role="list"
                  style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
                >
                  {tasks.map((task, index) => {
                    const catConfig = allCategories[task.category] || CATEGORIES.personal;
                    const isFirst = index === 0;
                    const isLast = index === tasks.length - 1;
                    const linkedDays = getLinkedDayKeys(customTimetable, task);

                    return (
                      <div
                        key={task.id}
                        className="card task-editor-card"
                        draggable
                        onDragStart={(e) => handleDragStart(e, day.key, index)}
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, day.key, index)}
                        style={{
                          padding: '10px 14px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          backgroundColor: 'var(--bg-card)',
                          boxShadow: 'var(--shadow-sm)',
                        }}
                      >
                        {/* Drag Handle & Reorder controls */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '2px', flexShrink: 0 }}>
                          <span
                            title="Drag to reorder"
                            style={{ cursor: 'grab', color: 'var(--text-muted)', display: 'inline-flex', padding: '4px' }}
                            aria-hidden="true"
                          >
                            <GripVertical size={16} />
                          </span>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <button
                              type="button"
                              className="btn-icon btn-secondary"
                              onClick={() => reorderTimetableTasks(day.key, index, index - 1)}
                              disabled={isFirst}
                              title="Move task up"
                              aria-label={`Move ${task.title} up`}
                              style={{ width: '22px', height: '22px', minHeight: '22px', padding: 0 }}
                            >
                              <ChevronUp size={12} />
                            </button>
                            <button
                              type="button"
                              className="btn-icon btn-secondary"
                              onClick={() => reorderTimetableTasks(day.key, index, index + 1)}
                              disabled={isLast}
                              title="Move task down"
                              aria-label={`Move ${task.title} down`}
                              style={{ width: '22px', height: '22px', minHeight: '22px', padding: 0 }}
                            >
                              <ChevronDown size={12} />
                            </button>
                          </div>
                        </div>

                        {/* Task Details */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: '0.96rem',
                              fontWeight: 800,
                              color: 'var(--text-primary)',
                              marginBottom: '4px',
                              wordBreak: 'break-word',
                            }}
                          >
                            {task.title}
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                            {/* Time badge showing start time and end time */}
                            <div
                              className="task-time-badge font-mono"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '0.78rem',
                                color: 'var(--text-secondary)',
                                fontWeight: 700,
                              }}
                            >
                              <Clock size={12} />
                              <span>{formatTaskTimeDisplay(task)}</span>
                            </div>

                            {/* Category Badge */}
                            <span
                              className="badge-pill"
                              style={{
                                backgroundColor: catConfig.badgeBg,
                                color: catConfig.badgeText,
                              }}
                            >
                              <span aria-hidden="true">{catConfig.icon}</span>
                              <span>{catConfig.label}</span>
                            </span>

                            {linkedDays.length > 1 && (
                              <span
                                className="badge-pill"
                                style={{
                                  backgroundColor: 'var(--teal-light)',
                                  color: 'var(--text-primary)',
                                }}
                                title="Added across multiple days"
                              >
                                <Link2 size={11} />
                                <span>{linkedDays.length} days</span>
                              </span>
                            )}

                            {conflictingIds.has(task.id) && (
                              <span
                                className="badge-pill"
                                style={{
                                  backgroundColor: 'var(--coral-light)',
                                  color: 'var(--coral)',
                                }}
                                title="Time overlaps with another task on this day"
                              >
                                <AlertTriangle size={11} />
                                <span>Overlap</span>
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Action Buttons: Edit and Delete */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                          <button
                            type="button"
                            className="btn-icon btn-secondary"
                            onClick={() => handleOpenEditModal(day.key, task)}
                            title="Edit task"
                            aria-label={`Edit ${task.title}`}
                            style={{ width: '34px', height: '34px', minHeight: '34px', padding: 0 }}
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            type="button"
                            className="btn-icon btn-secondary btn-task-delete"
                            onClick={() => deleteTimetableTask(day.key, task.id)}
                            title="Delete task from timetable"
                            aria-label={`Delete ${task.title}`}
                            style={{ width: '34px', height: '34px', minHeight: '34px', padding: 0 }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Add / Edit Timetable Task Modal */}
      <EditTimetableModal
        isOpen={modalState.isOpen}
        onClose={() =>
          setModalState({
            isOpen: false,
            initialData: null,
            defaultDayKey: 'monday',
            defaultDays: [...ALL_WEEK_DAYS],
          })
        }
        onSave={handleSaveModal}
        onDeleteGroup={(dayKey, taskId) => deleteTimetableTask(dayKey, taskId, 'group')}
        initialData={modalState.initialData}
        defaultDayKey={modalState.defaultDayKey}
        defaultDays={modalState.defaultDays}
        customTimetable={customTimetable}
      />

      {/* Copy Day Modal */}
      <CopyDayModal
        sourceDayKey={copySourceDay}
        onClose={() => setCopySourceDay(null)}
        onConfirm={copyDayToOtherDays}
      />

      {/* Clear All Timetable Confirmation Modal */}
      <ResetConfirmModal
        isOpen={isClearAllModalOpen}
        onClose={() => setIsClearAllModalOpen(false)}
        onConfirm={clearAllTimetable}
        title="Clear Entire Timetable?"
        message="This will remove all recurring tasks from Monday through Sunday so you can build your own schedule from scratch. Your past checklist history and streaks will NOT be deleted."
        confirmButtonText="Clear All Days"
        isDestructive={true}
      />

      {/* Load Sample Routine Confirmation Modal */}
      <ResetConfirmModal
        isOpen={isRestoreModalOpen}
        onClose={() => setIsRestoreModalOpen(false)}
        onConfirm={loadSampleRoutine}
        title="Load Sample Routine?"
        message="This will populate Monday through Sunday with a sample student routine. Your task completion checkmarks and streak records will NOT be deleted."
        confirmButtonText="Load Sample"
        isDestructive={false}
      />
    </div>
  );
}
