import { useActionState, useEffect, useRef, useState, type InputHTMLAttributes, type Ref } from 'react';
import { X, Plus } from 'lucide-react';
import type { DayKey, HabitDefinition, HabitIconId, HabitMode, TimeOfDay } from '../types/habitx';
import { DAY_ORDER, getTodayISO } from '../utils/date';
import { HABIT_ICON_META } from '../utils/icons';
import { HabitIcon } from './HabitIcon';

interface QuickAddSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onAddHabit: (habit: HabitDefinition) => void;
}

interface SheetInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  ref?: Ref<HTMLInputElement>; // React 19 direct ref prop (no forwardRef)
}

function SheetInput({ label, id, ref, className = '', ...props }: SheetInputProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="micro-label">
        {label}
      </label>
      <input
        id={id}
        ref={ref}
        {...props}
        className={`h-11 w-full rounded-xl border px-3.5 text-[16px] sm:text-sm outline-none transition-all duration-200 ${className}`}
        style={{
          backgroundColor: 'var(--well-bg)',
          borderColor: 'var(--border-card)',
          color: 'var(--text-primary)',
        }}
      />
    </div>
  );
}

interface AddHabitFormState {
  error: string | null;
}

const ICON_CHOICES = Object.keys(HABIT_ICON_META) as HabitIconId[];
const WEEKDAYS: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri'];

export function QuickAddSheet({ isOpen, onClose, onAddHabit }: QuickAddSheetProps) {
  const titleInputRef = useRef<HTMLInputElement>(null);
  const [selectedIcon, setSelectedIcon] = useState<HabitIconId>('sparkles');
  const [mode, setMode] = useState<HabitMode>('binary');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('morning');
  const [schedulePreset, setSchedulePreset] = useState<'all' | 'weekdays' | 'custom'>('all');
  const [customDays, setCustomDays] = useState<DayKey[]>([...DAY_ORDER]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const focusTimer = setTimeout(() => {
      titleInputRef.current?.focus();
    }, 60);

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  const [formState, formAction, isPending] = useActionState<AddHabitFormState, FormData>(
    async (_prevState, formData) => {
      const title = String(formData.get('title') || '').trim();
      const subtitle = String(formData.get('subtitle') || '').trim();
      const targetRaw = Number(formData.get('target') || 8);
      const unit = String(formData.get('unit') || '').trim();

      if (!title) {
        return { error: 'Please enter a habit name.' };
      }

      const scheduledDays =
        schedulePreset === 'all'
          ? [...DAY_ORDER]
          : schedulePreset === 'weekdays'
          ? [...WEEKDAYS]
          : customDays;

      if (scheduledDays.length === 0) {
        return { error: 'Select at least one day of the week.' };
      }

      const newHabit: HabitDefinition = {
        id: `habit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title,
        subtitle: subtitle || undefined,
        icon: selectedIcon,
        mode,
        target: mode === 'counter' ? Math.max(2, Math.min(999, Math.round(targetRaw) || 2)) : 1,
        unit: mode === 'counter' ? unit || 'units' : undefined,
        timeOfDay,
        scheduledDays,
        createdAt: getTodayISO(),
      };

      onAddHabit(newHabit);
      setMode('binary');
      setSelectedIcon('sparkles');
      setTimeOfDay('morning');
      setSchedulePreset('all');
      setCustomDays([...DAY_ORDER]);
      onClose();
      return { error: null };
    },
    { error: null }
  );

  if (!isOpen) return null;

  const toggleCustomDay = (day: DayKey) => {
    setSchedulePreset('custom');
    setCustomDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : DAY_ORDER.filter((d) => d === day || prev.includes(d))
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick Add Habit"
    >
      <div
        className="bento-surface sheet-enter max-h-[88dvh] w-full max-w-[440px] overflow-y-auto rounded-t-3xl p-5 pb-7 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <span className="micro-label" style={{ color: 'var(--accent-primary)' }}>
              NEW RITUAL
            </span>
            <h2 className="text-lg font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Quick-Add Habit
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="bento-surface flex h-9 w-9 items-center justify-center rounded-full transition-all duration-200 active:scale-[0.98] cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Close drawer"
          >
            <X size={17} />
          </button>
        </div>

        <form action={formAction} className="flex flex-col gap-4">
          {formState.error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-400"
            >
              {formState.error}
            </div>
          )}

          <SheetInput
            id="quick-habit-title"
            name="title"
            label="Habit Name *"
            ref={titleInputRef}
            placeholder="e.g. Deep Reading or Hydration"
            required
            maxLength={80}
          />

          <SheetInput
            id="quick-habit-subtitle"
            name="subtitle"
            label="Note / Duration (Optional)"
            placeholder="e.g. 20 min"
            maxLength={40}
          />

          {/* Icon Selector */}
          <div className="flex flex-col gap-1.5">
            <span className="micro-label">Category Icon</span>
            <div className="grid grid-cols-9 gap-1.5">
              {ICON_CHOICES.map((iconId) => {
                const active = selectedIcon === iconId;
                const meta = HABIT_ICON_META[iconId];
                return (
                  <button
                    key={iconId}
                    type="button"
                    onClick={() => setSelectedIcon(iconId)}
                    title={meta.label}
                    aria-label={meta.label}
                    className="flex h-9 items-center justify-center rounded-xl border transition-all duration-200 active:scale-[0.98] cursor-pointer"
                    style={{
                      backgroundColor: active ? meta.bgTint : 'var(--well-bg)',
                      borderColor: active ? meta.color : 'var(--border-card)',
                      color: active ? meta.color : 'var(--text-secondary)',
                    }}
                  >
                    <HabitIcon id={iconId} size={16} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Binary vs Target Counter Toggle */}
          <div className="flex flex-col gap-1.5">
            <span className="micro-label">Tracking Mode</span>
            <div
              className="grid grid-cols-2 gap-1.5 rounded-xl border p-1"
              style={{
                backgroundColor: 'var(--well-bg)',
                borderColor: 'var(--border-card)',
              }}
            >
              <button
                type="button"
                onClick={() => setMode('binary')}
                className="h-9 rounded-lg text-xs font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer"
                style={
                  mode === 'binary'
                    ? {
                        backgroundColor: 'var(--accent-primary)',
                        color: 'var(--accent-contrast)',
                      }
                    : { color: 'var(--text-secondary)' }
                }
              >
                Binary Check-Off
              </button>
              <button
                type="button"
                onClick={() => setMode('counter')}
                className="h-9 rounded-lg text-xs font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer"
                style={
                  mode === 'counter'
                    ? {
                        backgroundColor: 'var(--accent-primary)',
                        color: 'var(--accent-contrast)',
                      }
                    : { color: 'var(--text-secondary)' }
                }
              >
                Target Counter
              </button>
            </div>
          </div>

          {mode === 'counter' && (
            <div className="grid grid-cols-2 gap-2.5">
              <SheetInput
                id="quick-habit-target"
                name="target"
                label="Daily Target"
                type="number"
                defaultValue={8}
                min={2}
                max={999}
                className="font-mono-tabular"
              />
              <SheetInput
                id="quick-habit-unit"
                name="unit"
                label="Unit"
                placeholder="e.g. glasses, m"
                defaultValue="glasses"
                maxLength={20}
              />
            </div>
          )}

          {/* Time of Day */}
          <div className="flex flex-col gap-1.5">
            <span className="micro-label">Time of Day</span>
            <div
              className="grid grid-cols-2 gap-1.5 rounded-xl border p-1"
              style={{
                backgroundColor: 'var(--well-bg)',
                borderColor: 'var(--border-card)',
              }}
            >
              {(['morning', 'evening'] as const).map((tod) => (
                <button
                  key={tod}
                  type="button"
                  onClick={() => setTimeOfDay(tod)}
                  className="h-9 rounded-lg text-xs font-semibold capitalize transition-all duration-200 active:scale-[0.98] cursor-pointer"
                  style={
                    timeOfDay === tod
                      ? {
                          backgroundColor: 'var(--bg-card-elevated)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--border-card)',
                        }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  {tod === 'morning' ? 'Morning Rituals' : 'Evening'}
                </button>
              ))}
            </div>
          </div>

          {/* Schedule Days */}
          <div className="flex flex-col gap-2">
            <span className="micro-label">Repeat Schedule</span>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'all', label: 'Every Day' },
                { id: 'weekdays', label: 'Weekdays' },
                { id: 'custom', label: 'Custom Days' },
              ].map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setSchedulePreset(preset.id as 'all' | 'weekdays' | 'custom');
                    if (preset.id === 'all') setCustomDays([...DAY_ORDER]);
                    if (preset.id === 'weekdays') setCustomDays([...WEEKDAYS]);
                  }}
                  className="h-9 rounded-xl border text-xs font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer"
                  style={
                    schedulePreset === preset.id
                      ? {
                          backgroundColor: 'color-mix(in srgb, var(--accent-primary) 14%, transparent)',
                          borderColor: 'var(--accent-primary)',
                          color: 'var(--accent-primary)',
                        }
                      : {
                          backgroundColor: 'var(--well-bg)',
                          borderColor: 'var(--border-card)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {schedulePreset === 'custom' && (
              <div className="grid grid-cols-7 gap-1 pt-1">
                {DAY_ORDER.map((day) => {
                  const selected = customDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleCustomDay(day)}
                      className="h-8 rounded-lg border text-[11px] font-semibold uppercase transition-all duration-200 active:scale-[0.98] cursor-pointer"
                      style={
                        selected
                          ? {
                              backgroundColor: 'var(--accent-primary)',
                              borderColor: 'var(--accent-primary)',
                              color: 'var(--accent-contrast)',
                            }
                          : {
                              backgroundColor: 'var(--well-bg)',
                              borderColor: 'var(--border-card)',
                              color: 'var(--text-secondary)',
                            }
                      }
                    >
                      {day.slice(0, 1)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="mt-1 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold transition-all duration-200 active:scale-[0.98] cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-contrast)',
              boxShadow: 'var(--accent-glow)',
            }}
          >
            <Plus size={17} strokeWidth={2.5} />
            <span>{isPending ? 'Adding...' : 'Create Ritual'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
