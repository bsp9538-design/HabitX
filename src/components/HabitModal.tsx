import { useActionState, useEffect, useRef, useState, type InputHTMLAttributes, type Ref } from 'react';
import { Check, Plus, X } from 'lucide-react';
import type { CategoryId, DayKey, EditScope, HabitDefinition, HabitMode } from '../types/habitx.ts';
import { CATEGORY_LIST } from '../utils/categories.ts';
import { DAY_FULL_LABELS, DAY_ORDER, DAY_SHORT_LABELS, WEEKDAY_ORDER, WEEKEND_ORDER } from '../utils/date.ts';

interface HabitModalProps {
  isOpen: boolean;
  initialHabit: HabitDefinition | null;
  activeDayKey: DayKey;
  onClose: () => void;
  onCreate: (habit: HabitDefinition) => void;
  onUpdate: (
    habitId: string,
    patch: Omit<HabitDefinition, 'id' | 'createdAt'>,
    scope: EditScope
  ) => void;
}

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  ref?: Ref<HTMLInputElement>;
}

function ModalInput({ label, id, ref, className = '', ...props }: TextInputProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="eyebrow">
        {label}
      </label>
      <input
        id={id}
        ref={ref}
        {...props}
        className={`h-10 w-full min-w-0 rounded-xl border px-3 text-base outline-none transition-colors sm:text-sm ${className}`}
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
      />
    </div>
  );
}

interface FormResult {
  error: string | null;
}

function matchPreset(days: DayKey[]): 'all' | 'weekdays' | 'weekends' | 'custom' {
  if (days.length === 7) return 'all';
  if (days.length === 5 && WEEKDAY_ORDER.every((d) => days.includes(d))) return 'weekdays';
  if (days.length === 2 && WEEKEND_ORDER.every((d) => days.includes(d))) return 'weekends';
  return 'custom';
}

export function HabitModal({
  isOpen,
  initialHabit,
  activeDayKey,
  onClose,
  onCreate,
  onUpdate,
}: HabitModalProps) {
  if (!isOpen) return null;
  return (
    <HabitModalInner
      key={initialHabit?.id || 'create'}
      initialHabit={initialHabit}
      activeDayKey={activeDayKey}
      onClose={onClose}
      onCreate={onCreate}
      onUpdate={onUpdate}
    />
  );
}

function HabitModalInner({
  initialHabit,
  activeDayKey,
  onClose,
  onCreate,
  onUpdate,
}: Omit<HabitModalProps, 'isOpen'>) {
  const isEditing = Boolean(initialHabit);
  const titleRef = useRef<HTMLInputElement>(null);

  const [category, setCategory] = useState<CategoryId>(initialHabit?.category || 'mindfulness');
  const [mode, setMode] = useState<HabitMode>(initialHabit?.mode || 'binary');
  const [scheduledDays, setScheduledDays] = useState<DayKey[]>(
    initialHabit?.scheduledDays || [...DAY_ORDER]
  );
  const [editScope, setEditScope] = useState<EditScope>('all_days');

  useEffect(() => {
    const t = setTimeout(() => titleRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const [formState, formAction, isPending] = useActionState<FormResult, FormData>(
    async (_prev, formData) => {
      const title = String(formData.get('title') || '').trim();
      const startTime = String(formData.get('startTime') || '').trim();
      const endTime = String(formData.get('endTime') || '').trim();
      const notes = String(formData.get('notes') || '').trim();
      const targetVal = Number(formData.get('target') || 8);
      const unitVal = String(formData.get('unit') || '').trim();

      if (!title) {
        return { error: 'Please enter a habit or routine title.' };
      }

      if (scheduledDays.length === 0) {
        return { error: 'Please select at least one day of the week.' };
      }

      const payload: Omit<HabitDefinition, 'id' | 'createdAt'> = {
        title,
        category,
        mode,
        target: mode === 'counter' ? Math.max(2, Math.min(999, Math.round(targetVal) || 2)) : 1,
        unit: mode === 'counter' ? unitVal || 'times' : undefined,
        startTime: startTime || undefined,
        endTime: endTime || undefined,
        notes: notes || undefined,
        scheduledDays,
      };

      if (initialHabit) {
        onUpdate(initialHabit.id, payload, editScope);
      } else {
        onCreate({
          id: `habit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          createdAt: new Date().toISOString().slice(0, 10),
          ...payload,
        });
      }

      onClose();
      return { error: null };
    },
    { error: null }
  );

  const activePreset = matchPreset(scheduledDays);

  const toggleDay = (day: DayKey) => {
    setScheduledDays((prev) =>
      prev.includes(day)
        ? prev.filter((d) => d !== day)
        : DAY_ORDER.filter((d) => d === day || prev.includes(d))
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Edit Habit' : 'New Habit'}
    >
      <div
        className="studio-card modal-animate max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-5 pb-7 sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <span className="eyebrow" style={{ color: 'var(--accent-primary)' }}>
              {isEditing ? 'Update Habit' : 'Create Habit'}
            </span>
            <h2 className="text-lg font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              {isEditing ? 'Edit Routine Details' : 'New Daily Habit'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        <form action={formAction} className="flex flex-col gap-4">
          {formState.error && (
            <div
              role="alert"
              className="rounded-xl border px-3 py-2 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--accent-coral-soft)',
                borderColor: 'var(--accent-coral)',
                color: 'var(--accent-coral)',
              }}
            >
              {formState.error}
            </div>
          )}

          <ModalInput
            id="habit-title-input"
            name="title"
            label="Habit Name *"
            ref={titleRef}
            defaultValue={initialHabit?.title || ''}
            placeholder="e.g. Morning Meditation, LeetCode Practice, Hydration"
            maxLength={90}
            required
          />

          {/* Start & End Time Pickers */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ModalInput
              id="habit-start-time"
              name="startTime"
              label="Start Time (Optional)"
              type="time"
              defaultValue={initialHabit?.startTime || ''}
              className="font-mono-tabular"
            />
            <ModalInput
              id="habit-end-time"
              name="endTime"
              label="End Time (Optional)"
              type="time"
              defaultValue={initialHabit?.endTime || ''}
              className="font-mono-tabular"
            />
          </div>

          {/* Category Grid */}
          <div className="flex flex-col gap-1.5">
            <span className="eyebrow">Category</span>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {CATEGORY_LIST.map((cat) => {
                const selected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className="flex h-9 items-center gap-2 rounded-xl border px-2.5 text-xs font-semibold transition-all cursor-pointer"
                    style={
                      selected
                        ? {
                            backgroundColor: cat.bgSoft,
                            borderColor: cat.color,
                            color: cat.color,
                          }
                        : {
                            backgroundColor: 'var(--bg-subtle)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tracking Style */}
          <div className="flex flex-col gap-2">
            <span className="eyebrow">Tracking Type</span>
            <div
              className="grid grid-cols-2 gap-1.5 rounded-xl border p-1"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <button
                type="button"
                onClick={() => setMode('binary')}
                className="h-9 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                style={
                  mode === 'binary'
                    ? {
                        backgroundColor: 'var(--bg-card)',
                        color: 'var(--text-primary)',
                        boxShadow: '0 1px 2px rgba(15,23,42,0.08)',
                      }
                    : { color: 'var(--text-secondary)' }
                }
              >
                Check-Off (Done / Pending)
              </button>
              <button
                type="button"
                onClick={() => setMode('counter')}
                className="h-9 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                style={
                  mode === 'counter'
                    ? {
                        backgroundColor: 'var(--bg-card)',
                        color: 'var(--text-primary)',
                        boxShadow: '0 1px 2px rgba(15,23,42,0.08)',
                      }
                    : { color: 'var(--text-secondary)' }
                }
              >
                Counter Goal (e.g. 6/8)
              </button>
            </div>

            {mode === 'counter' && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <ModalInput
                  id="habit-target-input"
                  name="target"
                  label="Daily Target"
                  type="number"
                  min={2}
                  max={999}
                  defaultValue={initialHabit?.target && initialHabit.target > 1 ? initialHabit.target : 8}
                  className="font-mono-tabular"
                />
                <ModalInput
                  id="habit-unit-input"
                  name="unit"
                  label="Unit"
                  defaultValue={initialHabit?.unit || 'glasses'}
                  placeholder="glasses, pages, mins"
                  maxLength={20}
                />
              </div>
            )}
          </div>

          {/* Schedule Days (Show when creating OR editing across all days) */}
          {(!isEditing || editScope === 'all_days') && (
            <div className="flex flex-col gap-2">
              <span className="eyebrow">Repeat Schedule</span>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'all', label: 'All 7 Days', days: DAY_ORDER },
                  { id: 'weekdays', label: 'Weekdays (M–F)', days: WEEKDAY_ORDER },
                  { id: 'weekends', label: 'Weekends', days: WEEKEND_ORDER },
                ].map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setScheduledDays([...preset.days])}
                    className="h-9 rounded-xl border px-2 text-xs font-semibold transition-all cursor-pointer"
                    style={
                      activePreset === preset.id
                        ? {
                            backgroundColor: 'var(--accent-primary-soft)',
                            borderColor: 'var(--accent-primary)',
                            color: 'var(--accent-primary)',
                          }
                        : {
                            backgroundColor: 'var(--bg-subtle)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {DAY_ORDER.map((day) => {
                  const active = scheduledDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className="h-8 rounded-lg border text-[11px] font-bold uppercase transition-all cursor-pointer"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--accent-primary)',
                              borderColor: 'var(--accent-primary)',
                              color: '#FFFFFF',
                            }
                          : {
                              backgroundColor: 'var(--bg-subtle)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-secondary)',
                            }
                      }
                    >
                      {DAY_SHORT_LABELS[day].slice(0, 2)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Edit Scope Picker when editing an existing multi-day habit */}
          {isEditing && initialHabit && initialHabit.scheduledDays.length > 1 && (
            <div className="flex flex-col gap-1.5">
              <span className="eyebrow">Apply Changes To</span>
              <div className="grid grid-cols-1 gap-1.5">
                {[
                  {
                    id: 'this_day',
                    title: `Only ${DAY_FULL_LABELS[activeDayKey]}`,
                    desc: 'Detaches this day cleanly without changing other days',
                  },
                  {
                    id: 'weekdays_only',
                    title: 'Weekdays Only (Mon–Fri)',
                    desc: 'Updates Monday–Friday; keeps Saturday & Sunday untouched',
                  },
                  {
                    id: 'all_days',
                    title: 'All Scheduled Days',
                    desc: 'Applies changes across every day this habit repeats',
                  },
                ].map((opt) => (
                  <label
                    key={opt.id}
                    className="flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 text-xs"
                    style={
                      editScope === opt.id
                        ? {
                            backgroundColor: 'var(--accent-primary-soft)',
                            borderColor: 'var(--accent-primary)',
                          }
                        : {
                            backgroundColor: 'var(--bg-subtle)',
                            borderColor: 'var(--border-subtle)',
                          }
                    }
                  >
                    <input
                      type="radio"
                      name="editScope"
                      checked={editScope === opt.id}
                      onChange={() => setEditScope(opt.id as EditScope)}
                      className="mt-0.5 accent-indigo-600"
                    />
                    <div>
                      <div className="font-bold" style={{ color: 'var(--text-primary)' }}>
                        {opt.title}
                      </div>
                      <div style={{ color: 'var(--text-secondary)' }}>{opt.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="habit-notes" className="eyebrow">
              Notes (Optional)
            </label>
            <textarea
              id="habit-notes"
              name="notes"
              rows={2}
              defaultValue={initialHabit?.notes || ''}
              placeholder="Optional cue, checklist, or reminder note..."
              maxLength={280}
              className="w-full min-w-0 rounded-xl border p-3 text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div className="mt-1 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border px-4 text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl px-5 text-sm font-semibold text-white shadow-sm transition-all active:scale-[0.98] cursor-pointer"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              {isEditing ? <Check size={16} /> : <Plus size={16} />}
              <span>{isEditing ? 'Save Changes' : 'Create Habit'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
