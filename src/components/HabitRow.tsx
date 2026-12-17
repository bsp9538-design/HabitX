import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit2,
  FileText,
  Flame,
  Minus,
  Plus,
  Timer,
  Trash2,
} from 'lucide-react';
import type { HabitDefinition } from '../types/habitx.ts';
import { CATEGORY_MAP } from '../utils/categories.ts';
import { formatHabitTimeRange } from '../utils/time.ts';

interface HabitRowProps {
  habit: HabitDefinition;
  count: number;
  streak: number;
  onToggleBinary: (id: string) => void;
  onStepCounter: (id: string, delta: number) => void;
  onFocusHabit: (habit: HabitDefinition) => void;
  onEditHabit: (habit: HabitDefinition) => void;
  onDeleteHabit: (habit: HabitDefinition) => void;
}

export function HabitRow({
  habit,
  count,
  streak,
  onToggleBinary,
  onStepCounter,
  onFocusHabit,
  onEditHabit,
  onDeleteHabit,
}: HabitRowProps) {
  const [showNote, setShowNote] = useState(false);
  const category = CATEGORY_MAP[habit.category] || CATEGORY_MAP.personal;
  const isCounter = habit.mode === 'counter';
  const target = isCounter ? Math.max(2, habit.target) : 1;
  const current = isCounter ? Math.min(target, Math.max(0, count)) : count >= 1 ? 1 : 0;
  const isDone = current >= target;
  const pct = Math.round((current / target) * 100);
  const timeText = formatHabitTimeRange(habit);
  const hasNotes = Boolean(habit.notes?.trim());

  return (
    <div
      className={`studio-card group relative rounded-2xl px-4 py-3.5 transition-all duration-150 ${
        isDone ? 'opacity-70' : ''
      }`}
      style={{
        borderLeft: `3px solid ${isDone ? 'var(--accent-success)' : category.color}`,
      }}
    >
      <div className="flex items-start gap-3.5">
        {/* Left Control: Checkmark OR Compact Counter Badge */}
        {isCounter ? (
          <div className="mt-0.5 flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onStepCounter(habit.id, -1)}
              disabled={current <= 0}
              className="flex h-7 w-7 items-center justify-center rounded-lg border transition-all active:scale-95 disabled:opacity-35 cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              aria-label={`Decrease ${habit.title}`}
            >
              <Minus size={13} strokeWidth={2.5} />
            </button>
            <button
              type="button"
              onClick={() => onStepCounter(habit.id, 1)}
              disabled={current >= target}
              className="flex h-7 w-7 items-center justify-center rounded-lg border transition-all active:scale-95 disabled:opacity-45 cursor-pointer"
              style={
                isDone
                  ? {
                      backgroundColor: 'var(--accent-success)',
                      borderColor: 'var(--accent-success)',
                      color: '#FFFFFF',
                    }
                  : {
                      backgroundColor: 'var(--accent-primary-soft)',
                      borderColor: 'color-mix(in srgb, var(--accent-primary) 35%, transparent)',
                      color: 'var(--accent-primary)',
                    }
              }
              aria-label={`Increase ${habit.title}`}
            >
              <Plus size={13} strokeWidth={2.5} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onToggleBinary(habit.id)}
            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition-all active:scale-95 cursor-pointer ${
              isDone ? 'check-pop' : ''
            }`}
            style={
              isDone
                ? {
                    backgroundColor: 'var(--accent-success)',
                    borderColor: 'var(--accent-success)',
                    color: '#FFFFFF',
                  }
                : {
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-strong)',
                    color: 'transparent',
                  }
            }
            aria-pressed={isDone}
            aria-label={`Mark ${habit.title} as ${isDone ? 'pending' : 'completed'}`}
          >
            <Check size={14} strokeWidth={3} />
          </button>
        )}

        {/* Middle Content */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-[15px] font-semibold leading-snug ${isDone ? 'line-through' : ''}`}
              style={{ color: isDone ? 'var(--text-secondary)' : 'var(--text-primary)' }}
            >
              {habit.title}
            </span>
          </div>

          {/* Metadata Row */}
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
            <span
              className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold"
              style={{ backgroundColor: category.bgSoft, color: category.color }}
            >
              {category.label}
            </span>

            {timeText && (
              <span
                className="inline-flex items-center gap-1 text-[11px] font-medium font-mono-tabular"
                style={{ color: 'var(--text-secondary)' }}
              >
                <Clock size={11} />
                <span>{timeText}</span>
              </span>
            )}

            {streak > 0 && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold font-mono-tabular"
                style={{
                  backgroundColor: 'var(--accent-amber-soft)',
                  color: 'var(--accent-amber)',
                }}
                title={`${streak}-day habit streak`}
              >
                <Flame size={11} />
                <span>{streak}d</span>
              </span>
            )}

            {hasNotes && (
              <button
                type="button"
                onClick={() => setShowNote((v) => !v)}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-secondary)',
                }}
                aria-expanded={showNote}
              >
                <FileText size={10} />
                <span>Note</span>
                {showNote ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
              </button>
            )}
          </div>

          {/* Inline Progress Bar for Quantitative Habits */}
          {isCounter && (
            <div className="mt-2.5 flex items-center gap-2.5">
              <div
                className="h-1.5 flex-1 overflow-hidden rounded-full"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-200"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: isDone ? 'var(--accent-success)' : 'var(--accent-primary)',
                  }}
                />
              </div>
              <span
                className="text-[11px] font-bold font-mono-tabular"
                style={{ color: isDone ? 'var(--accent-success)' : 'var(--text-secondary)' }}
              >
                {current}/{target}
                {habit.unit ? ` ${habit.unit}` : ''}
              </span>
            </div>
          )}

          {hasNotes && showNote && (
            <p
              className="mt-2.5 rounded-lg border px-3 py-2 text-xs leading-relaxed"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              {habit.notes}
            </p>
          )}
        </div>

        {/* Right Action Icons */}
        <div className="flex shrink-0 items-center gap-1 sm:opacity-75 sm:transition-opacity sm:group-hover:opacity-100">
          <button
            type="button"
            onClick={() => onFocusHabit(habit)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'transparent',
              color: 'var(--text-secondary)',
            }}
            title={`Focus timer for ${habit.title}`}
            aria-label={`Start focus timer for ${habit.title}`}
          >
            <Timer size={14} />
          </button>

          <button
            type="button"
            onClick={() => onEditHabit(habit)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'transparent',
              color: 'var(--text-secondary)',
            }}
            title={`Edit ${habit.title}`}
            aria-label={`Edit ${habit.title}`}
          >
            <Edit2 size={14} />
          </button>

          <button
            type="button"
            onClick={() => onDeleteHabit(habit)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border transition-colors hover:text-rose-500 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'transparent',
              color: 'var(--text-secondary)',
            }}
            title={`Remove ${habit.title}`}
            aria-label={`Delete ${habit.title}`}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
