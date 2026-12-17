import React, { useState, useRef } from 'react';
import { Check, Clock, Edit2, Trash2, Flame, Timer, ChevronDown, ChevronUp, FileText, AlertTriangle } from 'lucide-react';
import { CATEGORIES, formatTaskTimeDisplay } from '../data/timetable';

function TaskCard({
  task,
  isCompleted,
  isCurrent = false,
  hasConflict = false,
  streak = 0,
  categoriesMap = CATEGORIES,
  completedSubtaskIds = [],
  onToggle,
  onToggleSubtask,
  onStartTimer,
  onEdit,
  onDelete,
}) {
  const categoryConfig = categoriesMap[task.category] || CATEGORIES.personal;
  const hasNotes = Boolean(task.notes && task.notes.trim());
  const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
  const hasExtras = hasNotes || subtasks.length > 0;

  const [isExpanded, setIsExpanded] = useState(false);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const touchStartRef = useRef(null);

  const completedSubSet = new Set(completedSubtaskIds);
  const completedSubCount = subtasks.filter((s) => completedSubSet.has(`${task.id}::${s.id}`)).length;

  const handleKeyDown = (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      onToggle(task.id);
    }
  };

  const handleTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      swiping: false,
    };
  };

  const handleTouchMove = (e) => {
    if (!touchStartRef.current || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - touchStartRef.current.x;
    const dy = e.touches[0].clientY - touchStartRef.current.y;

    if (!touchStartRef.current.swiping) {
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        touchStartRef.current.swiping = true;
      } else if (Math.abs(dy) > 12) {
        touchStartRef.current = null;
        return;
      }
    }

    if (touchStartRef.current?.swiping) {
      const clamped = Math.max(-90, Math.min(90, dx));
      setSwipeOffset(clamped);
    }
  };

  const handleTouchEnd = () => {
    if (touchStartRef.current?.swiping) {
      if (swipeOffset >= 65) {
        onToggle(task.id);
      } else if (swipeOffset <= -65) {
        onEdit?.(task);
      }
    }
    touchStartRef.current = null;
    setSwipeOffset(0);
  };

  return (
    <div
      className={`task-item-card ${isCompleted ? 'is-completed' : ''} ${isCurrent && !isCompleted ? 'is-current-task' : ''}`}
      style={swipeOffset !== 0 ? { transform: `translateX(${swipeOffset}px)`, transition: 'none' } : undefined}
      onClick={() => onToggle(task.id)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      role="button"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label={`${task.title}, time: ${task.time}, category: ${categoryConfig.label}, ${isCompleted ? 'completed' : 'pending'}`}
    >
      {swipeOffset > 24 && (
        <div className="swipe-action-hint swipe-right" aria-hidden="true">
          ✓ {isCompleted ? 'Undo' : 'Complete'}
        </div>
      )}
      {swipeOffset < -24 && (
        <div className="swipe-action-hint swipe-left" aria-hidden="true">
          ✎ Edit
        </div>
      )}

      <div className="task-card-main-row">
        {/* Accessible Checkbox */}
        <label
          className="checkbox-touch-area"
          onClick={(e) => e.stopPropagation()}
        >
          <input
            type="checkbox"
            className="native-checkbox-hidden"
            checked={isCompleted}
            onChange={() => onToggle(task.id)}
            aria-label={`Mark "${task.title}" as ${isCompleted ? 'incomplete' : 'complete'}`}
          />
          <div className={`custom-checkbox-box ${isCompleted ? 'checked' : ''}`}>
            {isCompleted && <Check size={16} strokeWidth={3} />}
          </div>
        </label>

        {/* Task Content */}
        <div className="task-details-col">
          <div className="task-title-row">
            <span className="task-title-text">{task.title}</span>
            {isCurrent && !isCompleted && (
              <span className="badge-pill task-now-pill">NOW</span>
            )}
          </div>

          <div className="task-meta-row">
            <div className="task-time-badge font-mono">
              <Clock size={12} />
              <span>{formatTaskTimeDisplay(task)}</span>
            </div>

            <span
              className="badge-pill"
              style={{
                backgroundColor: categoryConfig.badgeBg,
                color: categoryConfig.badgeText,
              }}
            >
              <span aria-hidden="true">{categoryConfig.icon}</span>
              <span>{categoryConfig.label}</span>
            </span>

            {streak > 0 && (
              <span
                className="badge-pill font-mono task-streak-pill"
                title={`Current task streak: ${streak} ${streak === 1 ? 'day' : 'days'}`}
              >
                <Flame size={11} color="var(--coral)" />
                <span>{streak}d</span>
              </span>
            )}

            {hasExtras && (
              <button
                type="button"
                className="badge-pill task-extras-toggle"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsExpanded((prev) => !prev);
                }}
                aria-expanded={isExpanded}
              >
                <FileText size={11} />
                <span>
                  {subtasks.length > 0 ? `${completedSubCount}/${subtasks.length} steps` : 'Notes'}
                </span>
                {isExpanded ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
              </button>
            )}

            {hasConflict && (
              <span
                className="badge-pill"
                style={{ backgroundColor: 'var(--coral-light)', color: 'var(--coral)' }}
                title="Overlaps with another task's time"
              >
                <AlertTriangle size={11} />
                <span>Overlap</span>
              </span>
            )}

            {task.isCustom && (
              <span
                className="badge-pill"
                style={{ backgroundColor: 'var(--yellow-light)', color: 'var(--text-primary)' }}
              >
                Custom
              </span>
            )}
          </div>
        </div>

        {/* Actions: Focus Timer, Edit, Delete */}
        <div className="task-actions-col" onClick={(e) => e.stopPropagation()}>
          {onStartTimer && (
            <button
              type="button"
              className="btn-icon btn-secondary btn-task-action"
              onClick={() => onStartTimer(task)}
              title="Start focus timer for this task"
              aria-label={`Start focus timer for ${task.title}`}
            >
              <Timer size={14} />
            </button>
          )}
          <button
            type="button"
            className="btn-icon btn-secondary btn-task-action"
            onClick={() => onEdit?.(task)}
            title={task.isCustom ? 'Edit custom task' : 'Edit timetable task'}
            aria-label={`Edit ${task.title}`}
          >
            <Edit2 size={14} />
          </button>
          <button
            type="button"
            className="btn-icon btn-secondary btn-task-action btn-task-delete"
            onClick={() => onDelete?.(task)}
            title={task.isCustom ? 'Delete custom task' : 'Remove task from this day'}
            aria-label={`Delete ${task.title}`}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Expandable Notes & Subtasks Drawer */}
      {hasExtras && isExpanded && (
        <div className="task-extras-drawer" onClick={(e) => e.stopPropagation()}>
          {hasNotes && (
            <p className="task-notes-text">{task.notes}</p>
          )}

          {subtasks.length > 0 && (
            <div className="task-subtasks-list">
              {subtasks.map((sub) => {
                const subDone = completedSubSet.has(`${task.id}::${sub.id}`);
                return (
                  <label key={sub.id} className={`task-subtask-item ${subDone ? 'done' : ''}`}>
                    <input
                      type="checkbox"
                      checked={subDone}
                      onChange={() => onToggleSubtask?.(task.id, sub.id)}
                    />
                    <span>{sub.title}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default React.memo(TaskCard);
