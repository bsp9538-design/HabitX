import { CheckCircle2, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import type { HabitDefinition } from '../types/habitx.ts';

export type FocusMode = 'focus' | 'short_break' | 'long_break';

interface FocusWidgetProps {
  mode: FocusMode;
  secondsLeft: number;
  durationMins: number;
  isRunning: boolean;
  activeHabit: HabitDefinition | null;
  todayFocusMinutes: number;
  onSelectMode: (mode: FocusMode) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onCompleteEarly: () => void;
}

export function FocusWidget({
  mode,
  secondsLeft,
  durationMins,
  isRunning,
  activeHabit,
  todayFocusMinutes,
  onSelectMode,
  onToggleRun,
  onReset,
  onCompleteEarly,
}: FocusWidgetProps) {
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const totalSecs = Math.max(1, durationMins * 60);
  const progressPct = Math.round(((totalSecs - secondsLeft) / totalSecs) * 100);

  return (
    <section className="studio-card rounded-2xl p-4" aria-label="Focus Timer">
      <div className="mb-3 flex items-center justify-between">
        <span className="eyebrow flex items-center gap-1.5">
          <Timer size={12} style={{ color: 'var(--accent-primary)' }} />
          <span>Focus Timer</span>
        </span>
        <span className="text-[11px] font-semibold font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
          {todayFocusMinutes}m today
        </span>
      </div>

      {/* Mode Switcher */}
      <div
        className="mb-3 grid grid-cols-3 gap-1 rounded-xl p-1"
        style={{ backgroundColor: 'var(--bg-subtle)' }}
      >
        {[
          { id: 'focus', label: '25m' },
          { id: 'short_break', label: '5m Break' },
          { id: 'long_break', label: '15m Long' },
        ].map((item) => {
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectMode(item.id as FocusMode)}
              className="rounded-lg py-1 text-[11px] font-semibold transition-all cursor-pointer"
              style={
                active
                  ? {
                      backgroundColor: 'var(--bg-card)',
                      color: 'var(--text-primary)',
                      boxShadow: '0 1px 2px rgba(15, 23, 42, 0.08)',
                    }
                  : { color: 'var(--text-secondary)' }
              }
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Timer Readout Box */}
      <div
        className="mb-3 rounded-xl border p-3.5 text-center"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div
          className="text-[11px] font-medium truncate"
          style={{ color: 'var(--text-secondary)' }}
        >
          {activeHabit ? `Focusing: ${activeHabit.title}` : mode === 'focus' ? 'Deep Focus Session' : 'Recovery Break'}
        </div>
        <div
          className="mt-1 text-3xl font-bold tracking-tight font-mono-tabular"
          style={{ color: 'var(--text-primary)' }}
        >
          {mins}:{secs}
        </div>
        <div
          className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full"
          style={{ backgroundColor: 'var(--border-subtle)' }}
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${progressPct}%`,
              backgroundColor: mode === 'focus' ? 'var(--accent-primary)' : 'var(--accent-success)',
            }}
          />
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleRun}
          className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold text-white transition-all active:scale-[0.98] cursor-pointer"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          {isRunning ? <Pause size={14} /> : <Play size={14} />}
          <span>{isRunning ? 'Pause' : secondsLeft < totalSecs ? 'Resume' : 'Start Focus'}</span>
        </button>

        <button
          type="button"
          onClick={onReset}
          className="flex h-9 w-9 items-center justify-center rounded-xl border transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
          title="Reset timer"
          aria-label="Reset timer"
        >
          <RotateCcw size={14} />
        </button>

        {mode === 'focus' && secondsLeft < totalSecs && (
          <button
            type="button"
            onClick={onCompleteEarly}
            className="flex h-9 w-9 items-center justify-center rounded-xl border transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-success-soft)',
              borderColor: 'transparent',
              color: 'var(--accent-success)',
            }}
            title="Log focus time now"
            aria-label="Log focus time now"
          >
            <CheckCircle2 size={15} />
          </button>
        )}
      </div>
    </section>
  );
}
