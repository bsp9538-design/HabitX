import { Flame, Minus, Plus } from 'lucide-react';
import type { HabitDefinition } from '../types/habitx';
import { HABIT_ICON_META } from '../utils/icons';
import { HabitIcon } from './HabitIcon';

interface HabitCardProps {
  habit: HabitDefinition;
  count: number;
  streak: number;
  onToggleBinary: (habitId: string) => void;
  onStepCounter: (habitId: string, delta: number) => void;
}

export function HabitCard({
  habit,
  count,
  streak,
  onToggleBinary,
  onStepCounter,
}: HabitCardProps) {
  const isCounter = habit.mode === 'counter';
  const target = isCounter ? Math.max(2, habit.target) : 1;
  const clampedCount = isCounter ? Math.min(target, Math.max(0, count)) : count >= 1 ? 1 : 0;
  const isCompleted = clampedCount >= target;
  const fillPct = Math.round((clampedCount / target) * 100);
  const iconMeta = HABIT_ICON_META[habit.icon] || HABIT_ICON_META.sparkles;

  return (
    <div
      className={`bento-surface relative overflow-hidden rounded-2xl px-3.5 py-3 transition-all duration-200 active:scale-[0.98] ${
        isCompleted ? 'opacity-65' : 'opacity-100'
      }`}
      onClick={!isCounter ? () => onToggleBinary(habit.id) : undefined}
      role={!isCounter ? 'button' : 'listitem'}
      tabIndex={!isCounter ? 0 : undefined}
      onKeyDown={
        !isCounter
          ? (e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                onToggleBinary(habit.id);
              }
            }
          : undefined
      }
      aria-label={`${habit.title}, ${isCompleted ? 'completed' : 'pending'}`}
    >
      {/* Subtle background progress fill bar for quantitative counter habits */}
      {isCounter && (
        <div
          className="pointer-events-none absolute inset-y-0 left-0 transition-all duration-300 ease-out"
          style={{
            width: `${fillPct}%`,
            backgroundColor: 'color-mix(in srgb, var(--accent-primary) 10%, transparent)',
          }}
          aria-hidden="true"
        />
      )}

      <div className="relative z-10 flex items-center gap-3">
        {/* Left: Squircle Category Icon */}
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
          style={{
            backgroundColor: iconMeta.bgTint,
            borderColor: 'var(--border-card)',
            color: iconMeta.color,
          }}
          aria-hidden="true"
        >
          <HabitIcon id={habit.icon} size={18} />
        </div>

        {/* Center: Title + Metadata + Streak Pill */}
        <div className="min-w-0 flex-1">
          <div
            className={`truncate text-[15px] font-medium leading-snug transition-all duration-200 ${
              isCompleted ? 'line-through' : ''
            }`}
            style={{
              color: isCompleted ? 'var(--text-secondary)' : 'var(--text-primary)',
            }}
          >
            {habit.title}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
            {isCounter ? (
              <span
                className="font-semibold font-mono-tabular"
                style={{ color: isCompleted ? 'var(--accent-primary)' : 'var(--text-secondary)' }}
              >
                {clampedCount}/{target}
                {habit.unit ? ` ${habit.unit}` : ''}
              </span>
            ) : (
              habit.subtitle && (
                <span style={{ color: 'var(--text-secondary)' }}>{habit.subtitle}</span>
              )
            )}

            {streak > 0 && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold font-mono-tabular"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--accent-streak) 15%, transparent)',
                  color: 'var(--accent-streak)',
                }}
              >
                <Flame size={10} strokeWidth={2.5} />
                <span>{streak}d</span>
              </span>
            )}
          </div>
        </div>

        {/* Right: Interactive Control (Circular Mechanical Check OR Counter Steppers) */}
        <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
          {isCounter ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onStepCounter(habit.id, -1)}
                disabled={clampedCount <= 0}
                className="flex h-8 w-8 items-center justify-center rounded-full border transition-all duration-200 active:scale-[0.98] disabled:opacity-35 cursor-pointer"
                style={{
                  backgroundColor: 'var(--well-bg)',
                  borderColor: 'var(--border-card)',
                  color: 'var(--text-primary)',
                }}
                aria-label={`Decrease ${habit.title}`}
              >
                <Minus size={14} strokeWidth={2.5} />
              </button>
              <button
                type="button"
                onClick={() => onStepCounter(habit.id, 1)}
                disabled={clampedCount >= target}
                className="flex h-8 w-8 items-center justify-center rounded-full border transition-all duration-200 active:scale-[0.98] disabled:opacity-45 cursor-pointer"
                style={
                  isCompleted
                    ? {
                        backgroundColor: 'var(--accent-primary)',
                        borderColor: 'var(--accent-primary)',
                        color: 'var(--accent-contrast)',
                        boxShadow: 'var(--accent-glow)',
                      }
                    : {
                        backgroundColor: 'color-mix(in srgb, var(--accent-primary) 14%, transparent)',
                        borderColor: 'color-mix(in srgb, var(--accent-primary) 40%, transparent)',
                        color: 'var(--accent-primary)',
                      }
                }
                aria-label={`Increase ${habit.title}`}
              >
                <Plus size={14} strokeWidth={2.5} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onToggleBinary(habit.id)}
              className="flex h-8 w-8 items-center justify-center rounded-full border transition-all duration-200 active:scale-[0.98] cursor-pointer"
              style={
                isCompleted
                  ? {
                      backgroundColor: 'var(--accent-primary)',
                      borderColor: 'var(--accent-primary)',
                      color: 'var(--accent-contrast)',
                      boxShadow: 'var(--accent-glow)',
                    }
                  : {
                      backgroundColor: 'var(--well-bg)',
                      borderColor: 'var(--border-card)',
                      color: 'transparent',
                    }
              }
              aria-pressed={isCompleted}
              aria-label={`Toggle ${habit.title}`}
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M3.2 8.4L6.4 11.6L12.8 4.4"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={isCompleted ? 'check-draw-active' : undefined}
                />
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
