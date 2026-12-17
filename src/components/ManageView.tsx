import { useRef, useState } from 'react';
import { Check, Download, Edit2, Moon, Plus, RotateCcw, Sun, Trash2, Upload, User } from 'lucide-react';
import type { DayKey, HabitDefinition, HabitXStore, ThemeMode } from '../types/habitx.ts';
import { CATEGORY_MAP } from '../utils/categories.ts';
import { DAY_ORDER, DAY_SHORT_LABELS } from '../utils/date.ts';
import { formatHabitTimeRange } from '../utils/time.ts';

interface ManageViewProps {
  store: HabitXStore;
  theme: ThemeMode;
  onSaveUserName: (name: string) => void;
  onToggleTheme: () => void;
  onOpenNewHabit: () => void;
  onEditHabit: (habit: HabitDefinition) => void;
  onDeleteHabit: (habit: HabitDefinition) => void;
  onToggleHabitDay: (habitId: string, dayKey: DayKey) => void;
  onChangeThreshold: (pct: number) => void;
  onLoadStarter: () => void;
  onClearAllHabits: () => void;
  onImportStore: (imported: HabitXStore) => void;
}

export function ManageView({
  store,
  theme,
  onSaveUserName,
  onToggleTheme,
  onOpenNewHabit,
  onEditHabit,
  onDeleteHabit,
  onToggleHabitDay,
  onChangeThreshold,
  onLoadStarter,
  onClearAllHabits,
  onImportStore,
}: ManageViewProps) {
  const [dayFilter, setDayFilter] = useState<'all' | DayKey>('all');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState(store.userName || '');
  const [nameSaved, setNameSaved] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSaveNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveUserName(nameDraft.trim());
    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 2000);
  };

  const visibleHabits =
    dayFilter === 'all'
      ? store.habits
      : store.habits.filter((h) => h.scheduledDays.includes(dayFilter));

  const handleExport = () => {
    const json = JSON.stringify(store, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `habitx-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as HabitXStore;
        if (!Array.isArray(parsed.habits) || !parsed.history) {
          setImportFeedback('Invalid backup file format.');
          return;
        }
        onImportStore({
          habits: parsed.habits,
          history: parsed.history,
          deadlines: Array.isArray(parsed.deadlines) ? parsed.deadlines : [],
          streakThreshold: typeof parsed.streakThreshold === 'number' ? parsed.streakThreshold : 80,
        });
        setImportFeedback('Backup imported successfully.');
      } catch {
        setImportFeedback('Could not read JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Schedule Builder */}
      <section className="studio-card rounded-2xl p-5" aria-label="Routine Schedule Manager">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              Weekly Schedule &amp; Routines
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Toggle which days each habit repeats or start from scratch.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onLoadStarter}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <RotateCcw size={13} />
              <span>Load Starter 5</span>
            </button>

            <button
              type="button"
              onClick={onOpenNewHabit}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Plus size={14} />
              <span>Add Habit</span>
            </button>
          </div>
        </div>

        {/* Day Filter Pills */}
        <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setDayFilter('all')}
            className="h-8 shrink-0 rounded-full border px-3 text-xs font-semibold cursor-pointer"
            style={
              dayFilter === 'all'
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
            All ({store.habits.length})
          </button>
          {DAY_ORDER.map((day) => (
            <button
              key={day}
              type="button"
              onClick={() => setDayFilter(day)}
              className="h-8 shrink-0 rounded-full border px-3 text-xs font-semibold cursor-pointer"
              style={
                dayFilter === day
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
              {DAY_SHORT_LABELS[day]}
            </button>
          ))}
        </div>

        {visibleHabits.length === 0 ? (
          <div
            className="rounded-xl border border-dashed p-6 text-center"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              No habits scheduled here
            </p>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
              Click Add Habit to create your custom routine, or Load Starter 5.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {visibleHabits.map((habit) => {
              const cat = CATEGORY_MAP[habit.category];
              const timeStr = formatHabitTimeRange(habit);
              return (
                <div
                  key={habit.id}
                  className="flex flex-col gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: cat?.color || 'var(--accent-primary)' }}
                      />
                      <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                        {habit.title}
                      </span>
                      {habit.mode === 'counter' && (
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-bold font-mono-tabular"
                          style={{
                            backgroundColor: 'var(--bg-card)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {habit.target} {habit.unit || ''}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {cat?.label} {timeStr ? `• ${timeStr}` : ''}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="grid grid-cols-7 gap-1">
                      {DAY_ORDER.map((day) => {
                        const on = habit.scheduledDays.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => onToggleHabitDay(habit.id, day)}
                            className="h-7 w-7 rounded-lg border text-[10px] font-bold uppercase cursor-pointer"
                            style={
                              on
                                ? {
                                    backgroundColor: 'var(--accent-primary)',
                                    borderColor: 'var(--accent-primary)',
                                    color: '#FFFFFF',
                                  }
                                : {
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-subtle)',
                                    color: 'var(--text-muted)',
                                  }
                            }
                            title={`Toggle ${DAY_SHORT_LABELS[day]}`}
                          >
                            {DAY_SHORT_LABELS[day].slice(0, 1)}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => onEditHabit(habit)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                      aria-label={`Edit ${habit.title}`}
                    >
                      <Edit2 size={14} />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteHabit(habit)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border hover:text-rose-500 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                      aria-label={`Delete ${habit.title}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Studio Preferences & Backup */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="studio-card rounded-2xl p-5">
          <h3 className="mb-3 text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
            Settings &amp; Personalization
          </h3>

          <form
            onSubmit={handleSaveNameSubmit}
            className="flex flex-col gap-2 border-b pb-3.5"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <label htmlFor="settings-display-name" className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Display Name
            </label>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Shown in your personalized welcome greeting on the Today view.
            </p>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <User
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  id="settings-display-name"
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder="Enter your name..."
                  maxLength={32}
                  className="h-9 w-full rounded-xl border pl-8 pr-3 text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                <Check size={13} />
                <span>{nameSaved ? 'Saved' : 'Save'}</span>
              </button>
            </div>
          </form>

          <div className="flex items-center justify-between border-b py-3" style={{ borderColor: 'var(--border-subtle)' }}>
            <div>
              <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                Appearance
              </div>
              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {theme === 'light' ? 'Nordic Daylight Light' : 'Midnight Slate Dark'}
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex h-9 items-center gap-2 rounded-xl border px-3 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
              <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
            </button>
          </div>

          <div className="pt-3">
            <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Daily Streak Qualification Target
            </div>
            <p className="mb-2.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
              Percentage of daily habits needed to keep your streak alive.
            </p>
            <div className="flex flex-wrap gap-2">
              {[70, 80, 90, 100].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => onChangeThreshold(pct)}
                  className="h-8 rounded-lg border px-3 text-xs font-bold font-mono-tabular cursor-pointer"
                  style={
                    store.streakThreshold === pct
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
                  {pct}%
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="studio-card rounded-2xl p-5">
          <h3 className="mb-3 text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
            Data &amp; Backups
          </h3>
          <p className="mb-4 text-xs" style={{ color: 'var(--text-secondary)' }}>
            All data stays locally in your browser. Export anytime or start completely blank.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <Download size={14} />
              <span>Export JSON</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <Upload size={14} />
              <span>Import JSON</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImport}
              className="hidden"
            />

            <button
              type="button"
              onClick={onClearAllHabits}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-coral-soft)',
                borderColor: 'transparent',
                color: 'var(--accent-coral)',
              }}
            >
              <Trash2 size={14} />
              <span>Start Blank</span>
            </button>
          </div>

          {importFeedback && (
            <p className="mt-3 text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>
              {importFeedback}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
