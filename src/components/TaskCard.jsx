import React, { useState, useRef } from 'react';
import {
  Clock,
  Edit2,
  Trash2,
  Flame,
  Timer,
  ChevronDown,
  ChevronUp,
  FileText,
  AlertTriangle,
  Minus,
  Plus,
} from 'lucide-react';
import { CATEGORIES, formatTaskTimeDisplay } from '../data/timetable';

function hexToRgba(hex, alpha = 0.14) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) {
    return `rgba(0, 229, 153, ${alpha})`;
  }
  const normalized = hex.slice(1);
  if (normalized.length !== 6) return `rgba(0, 229, 153, ${alpha})`;
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function TaskCard({
  task,
  isCompleted,
  isCurrent = false,
  hasConflict = false,
  streak = 0,
  taskCount = 0,
  categoriesMap = CATEGORIES,
  completedSubtaskIds = [],
  onToggle,
  onIncrementCount,
  onToggleSubtask,
  onStartTimer,
  onEdit,
  onDelete,
}) {
  const categoryConfig = categoriesMap[task.category] || CATEGORIES.personal;
  const hasNotes = Boolean(task.notes && task.notes.trim());
  const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
  const hasExtras = hasNotes || subtasks.length > 0;
  const isQuantitative = task.habitType === 'quantity' && Number(task.targetCount) > 1;
  const targetCount = isQuantitative ? Math.max(2, Number(task.targetCount)) : 1;
  const currentCount = isQuantitative
    ? Math.min(targetCount, Math.max(0, Number(taskCount || (isCompleted ? targetCount : 0))))
    : isCompleted
    ? 1
    : 0;
  const quantPct = isQuantitative ? Math.round((currentCount / targetCount) * 100) : 0;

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

  const squircleBg = hexToRgba(categoryConfig.accent, 0.14);
  const squircleBorder = hexToRgba(categoryConfig.accent, 0.28);

  return (
    <div
      className={`task-item-card ${isCompleted ? 'is-completed' : ''} ${isCurrent && !isCompleted ? 'is-current-task' : ''}`}
      style={swipeOffset !== 0 ? { transform: `translateX(${swipeOffset}px)`, transition: 'none' } : undefined}
      onClick={() => {
        if (!isQuantitative) {
          onToggle(task.id);
        }
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      role={isQuantitative ? 'listitem' : 'button'}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label={`${task.title}, time: ${task.time}, category: ${categoryConfig.label}, ${isCompleted ? 'completed' : 'pending'}`}
    >
      {swipeOffset > 24 && (
        <div className="swipe-action-hint swipe-right" aria-hidden="true">
          ✓ {isCompleted ? 'Undo' : 'Done'}
        </div>
      )}
      {swipeOffset < -24 && (
        <div className="swipe-action-hint swipe-left" aria-hidden="true">
          ✎ Edit
        </div>
      )}

      <div className="task-card-main-row">
        {/* Left: Squircle Category Icon */}
        <div
          className="habit-squircle-icon"
          style={{ backgroundColor: squircleBg, borderColor: squircleBorder }}
          aria-hidden="true"
        >
          <span>{categoryConfig.icon}</span>
        </div>

        {/* Center: Habit Title + Metadata + Optional Quantitative Bar */}
        <div className="task-details-col">
          <div className="task-title-row">
            <span className="task-title-text">{task.title}</span>
            {isCurrent && !isCompleted && (
              <span className="badge-pill task-now-pill">NOW</span>
            )}
          </div>

          <div className="task-meta-row">
            <span className="habit-meta-cat">{categoryConfig.label}</span>

            {task.time && task.time !== 'Anytime' && (
              <span className="task-time-badge font-mono">
                <Clock size={11} />
                <span>{formatTaskTimeDisplay(task)}</span>
              </span>
            )}

            {streak > 0 && (
              <span
                className="badge-pill font-mono task-streak-pill"
                title={`Current task streak: ${streak} ${streak === 1 ? 'day' : 'days'}`}
              >
                <Flame size={10} color="var(--accent-amber)" />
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
                <FileText size={10} />
                <span>
                  {subtasks.length > 0 ? `${completedSubCount}/${subtasks.length}` : 'Note'}
                </span>
                {isExpanded ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
              </button>
            )}

            {hasConflict && (
              <span
                className="badge-pill"
                style={{ backgroundColor: 'var(--coral-light)', color: 'var(--coral)', borderColor: 'transparent' }}
                title="Time overlap detected"
              >
                <AlertTriangle size={10} />
                <span>Overlap</span>
              </span>
            )}
          </div>

          {isQuantitative && (
            <div className="quant-progress-row" onClick={(e) => e.stopPropagation()}>
              <div className="quant-mini-bar">
                <div className="quant-mini-fill" style={{ width: `${quantPct}%` }} />
              </div>
              <span className="quant-readout font-mono">
                {currentCount}/{targetCount}{task.unit ? ` ${task.unit}` : ''}
              </span>
            </div>
          )}
        </div>

        {/* Right: Mechanical Check Button or Quantitative Micro-Steppers */}
        <div className="habit-right-control" onClick={(e) => e.stopPropagation()}>
          {isQuantitative ? (
            <div className="quant-stepper-group">
              <button
                type="button"
                className="quant-stepper-btn"
                onClick={() => onIncrementCount?.(task.id, -1)}
                disabled={currentCount <= 0}
                aria-label={`Decrease ${task.title}`}
              >
                <Minus size={13} strokeWidth={2.5} />
              </button>
              <button
                type="button"
                className={`quant-stepper-btn is-plus ${isCompleted ? 'done' : ''}`}
                onClick={() => onIncrementCount?.(task.id, 1)}
                disabled={currentCount >= targetCount}
                aria-label={`Increase ${task.title}`}
              >
                <Plus size={13} strokeWidth={2.5} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className={`mechanical-check-btn ${isCompleted ? 'checked' : ''}`}
              onClick={() => onToggle(task.id)}
              aria-pressed={isCompleted}
              aria-label={`Mark "${task.title}" as ${isCompleted ? 'incomplete' : 'complete'}`}
            >
              <svg className="check-draw-svg" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  className="check-draw-path"
                  d="M3.5 8.5L6.5 11.5L12.5 4.5"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Subtle Secondary Quick Toolbar (Hover/Focus/Expanded) */}
      <div className="task-quick-footer" onClick={(e) => e.stopPropagation()}>
        {onStartTimer && (
          <button
            type="button"
            className="task-subtle-btn"
            onClick={() => onStartTimer(task)}
            title="Start Focus Timer"
            aria-label={`Start focus timer for ${task.title}`}
          >
            <Timer size={12} />
            <span>Focus</span>
          </button>
        )}
        <button
          type="button"
          className="task-subtle-btn"
          onClick={() => onEdit?.(task)}
          title="Edit task"
          aria-label={`Edit ${task.title}`}
        >
          <Edit2 size={12} />
          <span>Edit</span>
        </button>
        <button
          type="button"
          className="task-subtle-btn is-danger"
          onClick={() => onDelete?.(task)}
          title={task.isCustom ? 'Delete custom task' : 'Remove task from this day'}
          aria-label={`Delete ${task.title}`}
        >
          <Trash2 size={12} />
          <span>Remove</span>
        </button>
      </div>

      {/* Expandable Notes & Subtasks Drawer */}
      {hasExtras && isExpanded && (
        <div className="task-extras-drawer" onClick={(e) => e.stopPropagation()}>
          {hasNotes && <p className="task-notes-text">{task.notes}</p>}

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
