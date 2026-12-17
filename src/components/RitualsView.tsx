import { Trash2, RotateCcw, Plus, Sun, Moon } from 'lucide-react';
import type { DayKey, HabitDefinition, ThemeMode } from '../types/habitx';
import { DAY_ORDER } from '../utils/date';
import { HABIT_ICON_META } from '../utils/icons';
import { HabitIcon } from './HabitIcon';

interface RitualsViewProps {
  habits: HabitDefinition[];
  theme: ThemeMode;
  onToggleTheme: () => void;
  onToggleHabitDay: (habitId: string, dayKey: DayKey) => void;
  onDeleteHabit: (habitId: string) => void;
  onOpenQuickAdd: () => void;
  onResetSamples: () => void;
}

export function RitualsView({
  habits,
  theme,
  onToggleTheme,
  onToggleHabitDay,
  onDeleteHabit,
  onOpenQuickAdd,
  onResetSamples,
}: RitualsViewProps) {
  return (
    <div className="flex flex-col gap-4 pb-6">
      {/* Ritual Actions Header Card */}
      <div className="bento-surface flex items-center justify-between rounded-2xl p-3.5">
        <div>
          <span className="micro-label">SYSTEM CONTROLS</span>
          <p className="mt-0.5 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            {habits.length} Active {habits.length === 1 ? 'Ritual' : 'Rituals'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetSamples}
            className="bento-surface inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
            title="Restore sample habits"
          >
            <RotateCcw size={13} />
            <span>Reset Seed</span>
          </button>

          <button
            type="button"
            onClick={onOpenQuickAdd}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-all duration-200 active:scale-[0.98] cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-contrast)',
              boxShadow: 'var(--accent-glow)',
            }}
          >
            <Plus size={14} strokeWidth={2.5} />
            <span>New</span>
          </button>
        </div>
      </div>

      {/* Scheduled Habits & Day Toggles */}
      <div className="flex flex-col gap-2.5">
        {habits.map((habit) => {
          const meta = HABIT_ICON_META[habit.icon] || HABIT_ICON_META.sparkles;
          return (
            <div key={habit.id} className="bento-surface rounded-2xl p-3.5">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                    style={{
                      backgroundColor: meta.bgTint,
                      borderColor: 'var(--border-card)',
                      color: meta.color,
                    }}
                  >
                    <HabitIcon id={habit.icon} size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {habit.title}
                    </div>
                    <div className="micro-label" style={{ fontSize: '10px' }}>
                      {habit.timeOfDay.toUpperCase()} • {habit.mode === 'counter' ? `${habit.target} ${habit.unit || ''}` : 'CHECK'}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteHabit(habit.id)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-all duration-200 active:scale-[0.98] hover:text-rose-400 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--well-bg)',
                    borderColor: 'var(--border-card)',
                    color: 'var(--text-secondary)',
                  }}
                  aria-label={`Delete ${habit.title}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>

              {/* Interactive Mon-Sun Schedule Chips */}
              <div className="mt-3 grid grid-cols-7 gap-1">
                {DAY_ORDER.map((dayKey) => {
                  const enabled = habit.scheduledDays.includes(dayKey);
                  return (
                    <button
                      key={dayKey}
                      type="button"
                      onClick={() => onToggleHabitDay(habit.id, dayKey)}
                      className="h-7 rounded-lg border text-[10px] font-bold uppercase transition-all duration-200 active:scale-[0.98] cursor-pointer"
                      style={
                        enabled
                          ? {
                              backgroundColor: 'color-mix(in srgb, var(--accent-primary) 16%, transparent)',
                              borderColor: 'var(--accent-primary)',
                              color: 'var(--accent-primary)',
                            }
                          : {
                              backgroundColor: 'var(--well-bg)',
                              borderColor: 'var(--border-card)',
                              color: 'var(--text-muted)',
                            }
                      }
                      aria-pressed={enabled}
                      title={`Toggle ${dayKey.toUpperCase()} for ${habit.title}`}
                    >
                      {dayKey.slice(0, 1)}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Appearance Switch Card */}
      <div className="bento-surface flex items-center justify-between rounded-2xl p-3.5">
        <div>
          <span className="micro-label">THEME ENGINE</span>
          <p className="mt-0.5 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            {theme === 'dark' ? 'Obsidian Dark' : 'Swiss Minimalist Light'}
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="bento-surface inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer"
          style={{ color: 'var(--text-primary)' }}
        >
          {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          <span>Switch Mode</span>
        </button>
      </div>
    </div>
  );
}
