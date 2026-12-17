import { useEffect, useMemo, useOptimistic, useRef, useState, useTransition } from 'react';
import confetti from 'canvas-confetti';
import {
  ChevronDown,
  ChevronRight,
  Coffee,
  Flame,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trophy,
} from 'lucide-react';
import type {
  DayKey,
  DeadlineItem,
  EditScope,
  HabitDefinition,
  HabitXStore,
  NavTab,
  ThemeMode,
  UndoToastState,
} from './types/habitx.ts';
import { addDays, getDayKey, getTodayISO } from './utils/date.ts';
import {
  calculateDayProgress,
  calculateGlobalStreak,
  calculateHabitStreak,
  createBlankStore,
  createSeedStore,
  getHabitCountForDate,
  getScheduledHabitsForDate,
  readStore,
  readTheme,
  updateHabitWithScope,
  writeStore,
  writeTheme,
} from './utils/storage.ts';
import { getTimeBucket, type TimeBucket } from './utils/time.ts';
import { AnalyticsView } from './components/AnalyticsView.tsx';
import { DeadlinesWidget } from './components/DeadlinesWidget.tsx';
import { FocusWidget, type FocusMode } from './components/FocusWidget.tsx';
import { HabitModal } from './components/HabitModal.tsx';
import { HabitRow } from './components/HabitRow.tsx';
import { Header } from './components/Header.tsx';
import { ManageView } from './components/ManageView.tsx';
import { MobileBottomNav } from './components/MobileBottomNav.tsx';
import { UndoToast } from './components/UndoToast.tsx';
import { WelcomeBanner } from './components/WelcomeBanner.tsx';
import { WeekStrip } from './components/WeekStrip.tsx';
import { WeekView } from './components/WeekView.tsx';

interface OptimisticCountPayload {
  dateStr: string;
  habitId: string;
  nextCount: number;
}

function applyOptimisticCount(store: HabitXStore, payload: OptimisticCountPayload): HabitXStore {
  const entry = store.history[payload.dateStr] || { counts: {} };
  return {
    ...store,
    history: {
      ...store.history,
      [payload.dateStr]: {
        ...entry,
        counts: {
          ...entry.counts,
          [payload.habitId]: payload.nextCount,
        },
      },
    },
  };
}

const GROUP_SECTIONS: { key: TimeBucket; label: string }[] = [
  { key: 'morning', label: 'Morning Routine' },
  { key: 'afternoon', label: 'Afternoon Focus' },
  { key: 'evening', label: 'Evening Wind-Down' },
  { key: 'anytime', label: 'Anytime Habits' },
];

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(readTheme);
  const [store, setStore] = useState<HabitXStore>(readStore);
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayISO);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'done'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCompletedDrawer, setShowCompletedDrawer] = useState(true);

  const [isHabitModalOpen, setIsHabitModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitDefinition | null>(null);
  const [toast, setToast] = useState<UndoToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Focus timer state (shared across Header & Sidebar Widget)
  const [focusMode, setFocusMode] = useState<FocusMode>('focus');
  const [focusDurationMins, setFocusDurationMins] = useState(25);
  const [focusSecondsLeft, setFocusSecondsLeft] = useState(25 * 60);
  const [focusRunning, setFocusRunning] = useState(false);
  const [focusHabit, setFocusHabit] = useState<HabitDefinition | null>(null);

  const [, startTransition] = useTransition();
  const [optimisticStore, dispatchOptimistic] = useOptimistic<HabitXStore, OptimisticCountPayload>(
    store,
    applyOptimisticCount
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    writeTheme(theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showUndo = (message: string, snapshot: HabitXStore) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), message, snapshot });
    toastTimerRef.current = setTimeout(() => setToast(null), 5000);
  };

  const commitStore = (nextStore: HabitXStore) => {
    setStore(nextStore);
    writeStore(nextStore);
  };

  // Focus Timer interval
  useEffect(() => {
    if (!focusRunning) {
      document.title = 'HabitX — Daily Habit & Routine Studio';
      return undefined;
    }

    const mm = String(Math.floor(focusSecondsLeft / 60)).padStart(2, '0');
    const ss = String(focusSecondsLeft % 60).padStart(2, '0');
    document.title = `${mm}:${ss} · ${focusHabit?.title || 'Focus'} | HabitX`;

    const id = setInterval(() => {
      setFocusSecondsLeft((prev) => {
        if (prev <= 1) {
          setFocusRunning(false);
          if (focusMode === 'focus') {
            const today = getTodayISO();
            setStore((curr) => {
              const entry = curr.history[today] || { counts: {} };
              const updated: HabitXStore = {
                ...curr,
                history: {
                  ...curr.history,
                  [today]: {
                    ...entry,
                    focusMinutes: (entry.focusMinutes || 0) + focusDurationMins,
                  },
                },
              };
              writeStore(updated);
              return updated;
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [focusRunning, focusSecondsLeft, focusMode, focusDurationMins, focusHabit]);

  const handleSelectFocusMode = (mode: FocusMode) => {
    setFocusRunning(false);
    setFocusMode(mode);
    const mins = mode === 'short_break' ? 5 : mode === 'long_break' ? 15 : 25;
    setFocusDurationMins(mins);
    setFocusSecondsLeft(mins * 60);
  };

  const handleFocusHabit = (habit: HabitDefinition) => {
    setFocusHabit(habit);
    setFocusMode('focus');
    setFocusDurationMins(25);
    setFocusSecondsLeft(25 * 60);
    setFocusRunning(true);
    setActiveTab('today');
  };

  const handleLogFocusEarly = () => {
    const elapsedMins = Math.max(1, Math.round((focusDurationMins * 60 - focusSecondsLeft) / 60));
    setFocusRunning(false);
    setFocusSecondsLeft(focusDurationMins * 60);
    const snapshot = store;
    const entry = store.history[selectedDate] || { counts: {} };
    commitStore({
      ...store,
      history: {
        ...store.history,
        [selectedDate]: {
          ...entry,
          focusMinutes: (entry.focusMinutes || 0) + elapsedMins,
        },
      },
    });
    showUndo(`Logged ${elapsedMins}m focus session`, snapshot);
  };

  // Habit Count & Toggle Actions with useOptimistic
  const updateHabitCount = (habit: HabitDefinition, nextCount: number, toastMsg: string) => {
    const snapshot = store;
    const payload: OptimisticCountPayload = {
      dateStr: selectedDate,
      habitId: habit.id,
      nextCount,
    };
    const nextStore = applyOptimisticCount(snapshot, payload);
    const prevProg = calculateDayProgress(snapshot, selectedDate);
    const nextProg = calculateDayProgress(nextStore, selectedDate);

    startTransition(() => {
      dispatchOptimistic(payload);
      commitStore(nextStore);
    });

    showUndo(toastMsg, snapshot);

    if (
      selectedDate === getTodayISO() &&
      !prevProg.qualified &&
      nextProg.qualified &&
      nextProg.totalCount > 0
    ) {
      try {
        confetti({ particleCount: 55, spread: 64, origin: { y: 0.72 } });
      } catch {
        // ignore
      }
    }
  };

  const handleToggleBinary = (habitId: string) => {
    const habit = optimisticStore.habits.find((h) => h.id === habitId);
    if (!habit) return;
    const curr = getHabitCountForDate(optimisticStore.history, selectedDate, habitId);
    const next = curr >= 1 ? 0 : 1;
    updateHabitCount(habit, next, next === 1 ? `Completed "${habit.title}"` : `Unchecked "${habit.title}"`);
  };

  const handleStepCounter = (habitId: string, delta: number) => {
    const habit = optimisticStore.habits.find((h) => h.id === habitId);
    if (!habit) return;
    const target = Math.max(2, habit.target);
    const curr = getHabitCountForDate(optimisticStore.history, selectedDate, habitId);
    const next = Math.min(target, Math.max(0, curr + delta));
    if (next === curr) return;
    updateHabitCount(habit, next, `${habit.title}: ${next}/${target}${habit.unit ? ` ${habit.unit}` : ''}`);
  };

  const handleToggleRestDay = () => {
    const snapshot = store;
    const entry = store.history[selectedDate] || { counts: {} };
    const nextRest = !entry.restDay;
    commitStore({
      ...store,
      history: {
        ...store.history,
        [selectedDate]: { ...entry, restDay: nextRest },
      },
    });
    showUndo(nextRest ? 'Rest Day enabled (streak protected)' : 'Rest Day removed', snapshot);
  };

  const handleResetDay = () => {
    const snapshot = store;
    const entry = store.history[selectedDate] || { counts: {} };
    commitStore({
      ...store,
      history: {
        ...store.history,
        [selectedDate]: { ...entry, counts: {} },
      },
    });
    showUndo('Reset progress for this day', snapshot);
  };

  const handleCreateHabit = (habit: HabitDefinition) => {
    const snapshot = store;
    commitStore({ ...store, habits: [...store.habits, habit] });
    showUndo(`Created "${habit.title}"`, snapshot);
  };

  const handleUpdateHabit = (
    habitId: string,
    patch: Omit<HabitDefinition, 'id' | 'createdAt'>,
    scope: EditScope
  ) => {
    const snapshot = store;
    const updated = updateHabitWithScope(
      store,
      habitId,
      getDayKey(selectedDate),
      selectedDate,
      patch,
      scope
    );
    commitStore(updated);
    showUndo(`Updated "${patch.title}"`, snapshot);
  };

  const handleDeleteHabit = (habit: HabitDefinition) => {
    const snapshot = store;
    commitStore({
      ...store,
      habits: store.habits.filter((h) => h.id !== habit.id),
    });
    showUndo(`Removed "${habit.title}"`, snapshot);
  };

  const handleToggleHabitDay = (habitId: string, dayKey: DayKey) => {
    const nextHabits = store.habits.map((h) => {
      if (h.id !== habitId) return h;
      const exists = h.scheduledDays.includes(dayKey);
      return {
        ...h,
        scheduledDays: exists
          ? h.scheduledDays.filter((d) => d !== dayKey)
          : [...h.scheduledDays, dayKey],
      };
    });
    commitStore({ ...store, habits: nextHabits });
  };

  // Deadlines handlers
  const handleAddDeadline = (item: Omit<DeadlineItem, 'id' | 'completed'>) => {
    const next: DeadlineItem = {
      id: `dl_${Date.now()}`,
      completed: false,
      ...item,
    };
    commitStore({
      ...store,
      deadlines: [...store.deadlines, next].sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    });
  };

  const handleToggleDeadline = (id: string) => {
    commitStore({
      ...store,
      deadlines: store.deadlines.map((d) => (d.id === id ? { ...d, completed: !d.completed } : d)),
    });
  };

  const handleDeleteDeadline = (id: string) => {
    commitStore({
      ...store,
      deadlines: store.deadlines.filter((d) => d.id !== id),
    });
  };

  const todayStr = getTodayISO();
  const scheduledToday = useMemo(
    () => getScheduledHabitsForDate(optimisticStore.habits, selectedDate),
    [optimisticStore.habits, selectedDate]
  );

  const dayProgress = useMemo(
    () => calculateDayProgress(optimisticStore, selectedDate),
    [optimisticStore, selectedDate]
  );

  const { currentStreak, longestStreak } = useMemo(
    () => calculateGlobalStreak(optimisticStore, todayStr),
    [optimisticStore, todayStr]
  );

  const habitStreaks = useMemo(() => {
    const map: Record<string, number> = {};
    scheduledToday.forEach((h) => {
      map[h.id] = calculateHabitStreak(optimisticStore, h, todayStr);
    });
    return map;
  }, [optimisticStore, scheduledToday, todayStr]);

  const filteredHabits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scheduledToday.filter((h) => {
      const done = getHabitCountForDate(optimisticStore.history, selectedDate, h.id) >= h.target;
      if (statusFilter === 'active' && done) return false;
      if (statusFilter === 'done' && !done) return false;
      if (q && !h.title.toLowerCase().includes(q) && !(h.notes || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [scheduledToday, optimisticStore.history, selectedDate, statusFilter, searchQuery]);

  const activeList = useMemo(
    () =>
      filteredHabits.filter(
        (h) => getHabitCountForDate(optimisticStore.history, selectedDate, h.id) < h.target
      ),
    [filteredHabits, optimisticStore.history, selectedDate]
  );

  const completedList = useMemo(
    () =>
      filteredHabits.filter(
        (h) => getHabitCountForDate(optimisticStore.history, selectedDate, h.id) >= h.target
      ),
    [filteredHabits, optimisticStore.history, selectedDate]
  );

  const groupedActive = useMemo(() => {
    return GROUP_SECTIONS.map((sec) => ({
      ...sec,
      items: activeList.filter((h) => getTimeBucket(h) === sec.key),
    })).filter((g) => g.items.length > 0);
  }, [activeList]);

  return (
    <div className="min-h-dvh pb-24 md:pb-12">
      <Header
        activeTab={activeTab}
        theme={theme}
        focusSecondsLeft={focusRunning ? focusSecondsLeft : null}
        focusRunning={focusRunning}
        onSelectTab={setActiveTab}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        onOpenNewHabit={() => {
          setEditingHabit(null);
          setIsHabitModalOpen(true);
        }}
        onJumpToday={() => {
          setSelectedDate(getTodayISO());
          setActiveTab('today');
        }}
      />

      <main className="mx-auto max-w-[1160px] px-4 pt-5 sm:px-6 sm:pt-6">
        {activeTab === 'today' && (
          <div className="flex flex-col gap-5">
            <WelcomeBanner
              userName={optimisticStore.userName}
              progress={dayProgress}
              currentStreak={currentStreak}
              isToday={selectedDate === todayStr}
            />

            <WeekStrip
              store={optimisticStore}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              onShiftDays={(delta) => setSelectedDate((d) => addDays(d, delta))}
              onJumpToday={() => setSelectedDate(getTodayISO())}
            />

            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_340px]">
              {/* Primary Left Workspace Column */}
              <div className="flex min-w-0 flex-col gap-4">
                {/* Daily Velocity Progress Card */}
                <section className="studio-card rounded-2xl p-4 sm:p-5" aria-label="Daily Progress">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="eyebrow">Daily Completion</span>
                      <div className="mt-1 flex items-baseline gap-2.5">
                        <span className="text-2xl font-bold font-mono-tabular sm:text-3xl" style={{ color: 'var(--text-primary)' }}>
                          {dayProgress.percentage}%
                        </span>
                        <span className="text-xs font-semibold font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
                          {dayProgress.completedCount} of {dayProgress.totalCount} completed
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {dayProgress.isRestDay ? (
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                          style={{ backgroundColor: 'var(--accent-primary-soft)', color: 'var(--accent-primary)' }}
                        >
                          <Coffee size={13} />
                          Rest Day · Streak Protected
                        </span>
                      ) : dayProgress.qualified && dayProgress.totalCount > 0 ? (
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                          style={{ backgroundColor: 'var(--accent-success-soft)', color: 'var(--accent-success)' }}
                        >
                          <Flame size={13} />
                          Streak Goal Met (≥ {optimisticStore.streakThreshold}%)
                        </span>
                      ) : dayProgress.totalCount > 0 ? (
                        <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                          Reach {optimisticStore.streakThreshold}% for streak
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${dayProgress.percentage}%`,
                        backgroundColor: dayProgress.qualified ? 'var(--accent-success)' : 'var(--accent-primary)',
                      }}
                    />
                  </div>
                </section>

                {/* Routine Filter & Controls Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-1 rounded-xl border p-1" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
                    {(['all', 'active', 'done'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setStatusFilter(status)}
                        className="rounded-lg px-3 py-1 text-xs font-semibold capitalize transition-colors cursor-pointer"
                        style={
                          statusFilter === status
                            ? { backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }
                            : { color: 'var(--text-secondary)' }
                        }
                      >
                        {status}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-1 items-center justify-end gap-2 sm:flex-initial">
                    <div className="relative flex-1 sm:w-44">
                      <Search
                        size={13}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                        style={{ color: 'var(--text-muted)' }}
                      />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search habits..."
                        className="h-8 w-full rounded-xl border pl-8 pr-3 text-xs outline-none"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleToggleRestDay}
                      className="inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold cursor-pointer"
                      style={
                        dayProgress.isRestDay
                          ? {
                              backgroundColor: 'var(--accent-amber-soft)',
                              borderColor: 'var(--accent-amber)',
                              color: 'var(--accent-amber)',
                            }
                          : {
                              backgroundColor: 'var(--bg-card)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-secondary)',
                            }
                      }
                      title="Toggle Rest Day (protects streak)"
                    >
                      <Coffee size={13} />
                      <span className="hidden sm:inline">Rest Day</span>
                    </button>

                    {dayProgress.completedCount > 0 && (
                      <button
                        type="button"
                        onClick={handleResetDay}
                        className="inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold cursor-pointer"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-secondary)',
                        }}
                        title="Reset completions for this day"
                      >
                        <RotateCcw size={12} />
                        <span className="hidden sm:inline">Reset</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setActiveTab('manage')}
                      className="inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                      title="Manage schedule"
                    >
                      <SlidersHorizontal size={12} />
                      <span className="hidden sm:inline">Schedule</span>
                    </button>
                  </div>
                </div>

                {/* Habits Checklist */}
                {scheduledToday.length === 0 ? (
                  <div className="studio-card rounded-2xl border-dashed p-8 text-center">
                    <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                      No habits scheduled for this day
                    </h3>
                    <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      Add a habit or edit your weekly schedule in Manage.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingHabit(null);
                        setIsHabitModalOpen(true);
                      }}
                      className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white cursor-pointer"
                      style={{ backgroundColor: 'var(--accent-primary)' }}
                    >
                      <Plus size={14} />
                      <span>Add Habit</span>
                    </button>
                  </div>
                ) : filteredHabits.length === 0 ? (
                  <div className="studio-card rounded-2xl p-6 text-center">
                    <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      No matching habits
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('all');
                        setSearchQuery('');
                      }}
                      className="mt-2 text-xs font-semibold underline cursor-pointer"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      Clear filters
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-5">
                    {groupedActive.map((group) => (
                      <section key={group.key} className="flex flex-col gap-2.5">
                        <div className="flex items-center justify-between px-1">
                          <span className="eyebrow">{group.label}</span>
                          <span className="eyebrow font-mono-tabular">{group.items.length}</span>
                        </div>
                        <div className="flex flex-col gap-2.5">
                          {group.items.map((habit) => (
                            <HabitRow
                              key={habit.id}
                              habit={habit}
                              count={getHabitCountForDate(optimisticStore.history, selectedDate, habit.id)}
                              streak={habitStreaks[habit.id] || 0}
                              onToggleBinary={handleToggleBinary}
                              onStepCounter={handleStepCounter}
                              onFocusHabit={handleFocusHabit}
                              onEditHabit={(h) => {
                                setEditingHabit(h);
                                setIsHabitModalOpen(true);
                              }}
                              onDeleteHabit={handleDeleteHabit}
                            />
                          ))}
                        </div>
                      </section>
                    ))}

                    {completedList.length > 0 && (
                      <section className="flex flex-col gap-2">
                        <button
                          type="button"
                          onClick={() => setShowCompletedDrawer((v) => !v)}
                          className="flex items-center justify-between rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                          aria-expanded={showCompletedDrawer}
                        >
                          <span className="eyebrow flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                            {showCompletedDrawer ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            Completed ({completedList.length})
                          </span>
                          <span className="eyebrow font-mono-tabular" style={{ color: 'var(--accent-success)' }}>
                            {showCompletedDrawer ? 'Collapse' : 'Show'}
                          </span>
                        </button>

                        {showCompletedDrawer && (
                          <div className="flex flex-col gap-2">
                            {completedList.map((habit) => (
                              <HabitRow
                                key={habit.id}
                                habit={habit}
                                count={getHabitCountForDate(optimisticStore.history, selectedDate, habit.id)}
                                streak={habitStreaks[habit.id] || 0}
                                onToggleBinary={handleToggleBinary}
                                onStepCounter={handleStepCounter}
                                onFocusHabit={handleFocusHabit}
                                onEditHabit={(h) => {
                                  setEditingHabit(h);
                                  setIsHabitModalOpen(true);
                                }}
                                onDeleteHabit={handleDeleteHabit}
                              />
                            ))}
                          </div>
                        )}
                      </section>
                    )}
                  </div>
                )}
              </div>

              {/* Right Sidebar Column (Streaks, Focus Timer, Deadlines) */}
              <aside className="flex flex-col gap-4">
                {/* Streak Highlight Card */}
                <section className="studio-card rounded-2xl p-4" aria-label="Streak Summary">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="eyebrow flex items-center gap-1.5">
                        <Flame size={12} style={{ color: 'var(--accent-amber)' }} />
                        Active Streak
                      </span>
                      <div className="mt-1.5 text-3xl font-bold font-mono-tabular" style={{ color: 'var(--text-primary)' }}>
                        {currentStreak} <span className="text-sm font-semibold">DAYS</span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="eyebrow">Best Record</span>
                      <div className="mt-1.5 flex items-center justify-end gap-1.5 text-xl font-bold font-mono-tabular" style={{ color: 'var(--text-primary)' }}>
                        <Trophy size={16} style={{ color: 'var(--accent-amber)' }} />
                        <span>{longestStreak}d</span>
                      </div>
                    </div>
                  </div>
                </section>

                <FocusWidget
                  mode={focusMode}
                  secondsLeft={focusSecondsLeft}
                  durationMins={focusDurationMins}
                  isRunning={focusRunning}
                  activeHabit={focusHabit}
                  todayFocusMinutes={dayProgress.focusMinutes}
                  onSelectMode={handleSelectFocusMode}
                  onToggleRun={() => setFocusRunning((r) => !r)}
                  onReset={() => {
                    setFocusRunning(false);
                    setFocusSecondsLeft(focusDurationMins * 60);
                  }}
                  onCompleteEarly={handleLogFocusEarly}
                />

                <DeadlinesWidget
                  deadlines={store.deadlines}
                  onAddDeadline={handleAddDeadline}
                  onToggleDeadline={handleToggleDeadline}
                  onDeleteDeadline={handleDeleteDeadline}
                />
              </aside>
            </div>
          </div>
        )}

        {activeTab === 'week' && (
          <WeekView
            store={optimisticStore}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onOpenDay={(dateStr) => {
              setSelectedDate(dateStr);
              setActiveTab('today');
            }}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView
            store={optimisticStore}
            onJumpToDate={(dateStr) => {
              setSelectedDate(dateStr);
              setActiveTab('today');
            }}
          />
        )}

        {activeTab === 'manage' && (
          <ManageView
            store={store}
            theme={theme}
            onSaveUserName={(nextName) => {
              const snapshot = store;
              commitStore({ ...store, userName: nextName });
              showUndo(nextName ? `Greeting updated for ${nextName}` : 'Display name cleared', snapshot);
            }}
            onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            onOpenNewHabit={() => {
              setEditingHabit(null);
              setIsHabitModalOpen(true);
            }}
            onEditHabit={(h) => {
              setEditingHabit(h);
              setIsHabitModalOpen(true);
            }}
            onDeleteHabit={handleDeleteHabit}
            onToggleHabitDay={handleToggleHabitDay}
            onChangeThreshold={(pct) => commitStore({ ...store, streakThreshold: pct })}
            onLoadStarter={() => {
              const snapshot = store;
              commitStore(createSeedStore(todayStr));
              showUndo('Starter routines loaded', snapshot);
            }}
            onClearAllHabits={() => {
              const snapshot = store;
              commitStore(createBlankStore());
              showUndo('Workspace cleared', snapshot);
            }}
            onImportStore={(imported) => {
              const snapshot = store;
              commitStore(imported);
              showUndo('Backup imported', snapshot);
            }}
          />
        )}
      </main>

      <MobileBottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

      <HabitModal
        isOpen={isHabitModalOpen}
        initialHabit={editingHabit}
        activeDayKey={getDayKey(selectedDate)}
        onClose={() => {
          setIsHabitModalOpen(false);
          setEditingHabit(null);
        }}
        onCreate={handleCreateHabit}
        onUpdate={handleUpdateHabit}
      />

      <UndoToast
        toast={toast}
        onUndo={() => {
          if (!toast) return;
          if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
          commitStore(toast.snapshot);
          setToast(null);
        }}
      />
    </div>
  );
}
