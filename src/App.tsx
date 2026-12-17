import { useEffect, useMemo, useOptimistic, useRef, useState, useTransition } from 'react';
import confetti from 'canvas-confetti';
import type { DayKey, HabitDefinition, HabitXStore, NavTab, ThemeMode, UndoToastState } from './types/habitx';
import { addDays, getTodayISO } from './utils/date';
import {
  calculateDayProgress,
  calculateGlobalStreak,
  calculateHabitStreak,
  calculateMomentumPoints,
  createInitialSeedStore,
  getHabitCountForDate,
  getScheduledHabitsForDate,
  readHabitXStore,
  readStoredTheme,
  writeHabitXStore,
  writeStoredTheme,
} from './utils/storage';
import { Header } from './components/Header';
import { WeekScrubber } from './components/WeekScrubber';
import { VelocityBento } from './components/VelocityBento';
import { HabitCard } from './components/HabitCard';
import { QuickAddSheet } from './components/QuickAddSheet';
import { InsightsView } from './components/InsightsView';
import { RitualsView } from './components/RitualsView';
import { BottomDock } from './components/BottomDock';
import { UndoToast } from './components/UndoToast';

interface OptimisticCountUpdate {
  dateStr: string;
  habitId: string;
  nextCount: number;
}

function applyCountUpdate(store: HabitXStore, update: OptimisticCountUpdate): HabitXStore {
  const existingEntry = store.history[update.dateStr] || { counts: {} };
  return {
    ...store,
    history: {
      ...store.history,
      [update.dateStr]: {
        counts: {
          ...existingEntry.counts,
          [update.habitId]: update.nextCount,
        },
      },
    },
  };
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(readStoredTheme);
  const [store, setStore] = useState<HabitXStore>(readHabitXStore);
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayISO);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [undoToast, setUndoToast] = useState<UndoToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [, startTransition] = useTransition();

  // React 19 useOptimistic for zero-latency habit check-offs and counter steppers
  const [optimisticStore, dispatchOptimistic] = useOptimistic<HabitXStore, OptimisticCountUpdate>(
    store,
    applyCountUpdate
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    writeStoredTheme(theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const triggerUndoToast = (message: string, snapshot: HabitXStore) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setUndoToast({ id: Date.now(), message, snapshot });
    toastTimerRef.current = setTimeout(() => {
      setUndoToast(null);
    }, 5000);
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const commitCountChange = (habit: HabitDefinition, nextCount: number, toastLabel: string) => {
    const snapshot = store;
    const update: OptimisticCountUpdate = {
      dateStr: selectedDate,
      habitId: habit.id,
      nextCount,
    };

    const nextStore = applyCountUpdate(snapshot, update);
    const prevProg = calculateDayProgress(snapshot, selectedDate);
    const nextProg = calculateDayProgress(nextStore, selectedDate);

    // Optimistically update UI inside a transition and persist committed state
    startTransition(() => {
      dispatchOptimistic(update);
      setStore(nextStore);
      writeHabitXStore(nextStore);
    });

    triggerUndoToast(toastLabel, snapshot);

    if (
      selectedDate === getTodayISO() &&
      nextProg.totalCount > 0 &&
      nextProg.percentage === 100 &&
      prevProg.percentage < 100
    ) {
      try {
        confetti({
          particleCount: 55,
          spread: 64,
          origin: { y: 0.75 },
          colors: ['#00E599', '#FF9F1C', '#3B82F6', '#FF4F00'],
        });
      } catch {
        // confetti optional
      }
    }
  };

  const handleToggleBinary = (habitId: string) => {
    const habit = optimisticStore.habits.find((h) => h.id === habitId);
    if (!habit) return;
    const current = getHabitCountForDate(optimisticStore.history, selectedDate, habitId);
    const nextCount = current >= 1 ? 0 : 1;
    const label = nextCount === 1 ? `Completed "${habit.title}"` : `Marked "${habit.title}" pending`;
    commitCountChange(habit, nextCount, label);
  };

  const handleStepCounter = (habitId: string, delta: number) => {
    const habit = optimisticStore.habits.find((h) => h.id === habitId);
    if (!habit) return;
    const target = Math.max(2, habit.target);
    const current = getHabitCountForDate(optimisticStore.history, selectedDate, habitId);
    const nextCount = Math.min(target, Math.max(0, current + delta));
    if (nextCount === current) return;
    const unitLabel = habit.unit ? ` ${habit.unit}` : '';
    commitCountChange(habit, nextCount, `${habit.title}: ${nextCount}/${target}${unitLabel}`);
  };

  const handleUndo = () => {
    if (!undoToast) return;
    const restored = undoToast.snapshot;
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setStore(restored);
    writeHabitXStore(restored);
    setUndoToast(null);
  };

  const handleAddHabit = (newHabit: HabitDefinition) => {
    const nextStore: HabitXStore = {
      ...store,
      habits: [...store.habits, newHabit],
    };
    setStore(nextStore);
    writeHabitXStore(nextStore);
    triggerUndoToast(`Added "${newHabit.title}"`, store);
  };

  const handleToggleHabitDay = (habitId: string, dayKey: DayKey) => {
    const nextHabits = store.habits.map((h) => {
      if (h.id !== habitId) return h;
      const exists = h.scheduledDays.includes(dayKey);
      const nextDays = exists
        ? h.scheduledDays.filter((d) => d !== dayKey)
        : [...h.scheduledDays, dayKey];
      return { ...h, scheduledDays: nextDays };
    });
    const nextStore: HabitXStore = { ...store, habits: nextHabits };
    setStore(nextStore);
    writeHabitXStore(nextStore);
  };

  const handleDeleteHabit = (habitId: string) => {
    const target = store.habits.find((h) => h.id === habitId);
    const nextStore: HabitXStore = {
      ...store,
      habits: store.habits.filter((h) => h.id !== habitId),
    };
    setStore(nextStore);
    writeHabitXStore(nextStore);
    if (target) {
      triggerUndoToast(`Removed "${target.title}"`, store);
    }
  };

  const handleResetSamples = () => {
    const fresh = createInitialSeedStore(getTodayISO());
    setStore(fresh);
    writeHabitXStore(fresh);
    triggerUndoToast('Sample habits restored', store);
  };

  const todayStr = getTodayISO();
  const scheduledToday = useMemo(
    () => getScheduledHabitsForDate(optimisticStore.habits, selectedDate),
    [optimisticStore.habits, selectedDate]
  );

  const morningHabits = useMemo(
    () => scheduledToday.filter((h) => h.timeOfDay === 'morning'),
    [scheduledToday]
  );
  const eveningHabits = useMemo(
    () => scheduledToday.filter((h) => h.timeOfDay === 'evening'),
    [scheduledToday]
  );

  const dayProgress = useMemo(
    () => calculateDayProgress(optimisticStore, selectedDate),
    [optimisticStore, selectedDate]
  );

  const { currentStreak, longestStreak } = useMemo(
    () => calculateGlobalStreak(optimisticStore, todayStr),
    [optimisticStore, todayStr]
  );

  const momentumPoints = useMemo(
    () => calculateMomentumPoints(optimisticStore, selectedDate, todayStr),
    [optimisticStore, selectedDate, todayStr]
  );

  const habitStreaksMap = useMemo(() => {
    const map: Record<string, number> = {};
    scheduledToday.forEach((h) => {
      map[h.id] = calculateHabitStreak(optimisticStore, h, todayStr);
    });
    return map;
  }, [optimisticStore, scheduledToday, todayStr]);

  const renderHabitGroup = (label: string, list: HabitDefinition[]) => {
    if (list.length === 0) return null;
    return (
      <section className="flex flex-col gap-2.5" aria-label={label}>
        <div className="flex items-center justify-between px-0.5">
          <span className="micro-label">{label}</span>
          <span className="micro-label font-mono-tabular">{list.length}</span>
        </div>
        <div className="flex flex-col gap-2">
          {list.map((habit) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              count={getHabitCountForDate(optimisticStore.history, selectedDate, habit.id)}
              streak={habitStreaksMap[habit.id] || 0}
              onToggleBinary={handleToggleBinary}
              onStepCounter={handleStepCounter}
            />
          ))}
        </div>
      </section>
    );
  };

  return (
    <div className="min-h-dvh w-full">
      <div className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col pb-28">
        <Header
          activeTab={activeTab}
          selectedDate={selectedDate}
          momentumPoints={momentumPoints}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onJumpToday={() => {
            setSelectedDate(getTodayISO());
            setActiveTab('today');
          }}
        />

        <main className="flex-1 px-4 pt-3">
          {activeTab === 'today' && (
            <div>
              <WeekScrubber
                store={optimisticStore}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                onShiftWeek={(delta) => setSelectedDate((curr) => addDays(curr, delta))}
                onJumpToday={() => setSelectedDate(getTodayISO())}
              />

              <VelocityBento
                store={optimisticStore}
                progress={dayProgress}
                currentStreak={currentStreak}
                longestStreak={longestStreak}
              />

              {scheduledToday.length === 0 ? (
                <div className="bento-surface rounded-2xl p-6 text-center">
                  <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    No habits scheduled for this day
                  </p>
                  <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Tap + in the dock below to create a habit.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-5">
                  {renderHabitGroup('MORNING RITUALS', morningHabits)}
                  {renderHabitGroup('EVENING', eveningHabits)}
                </div>
              )}
            </div>
          )}

          {activeTab === 'insights' && (
            <InsightsView
              store={optimisticStore}
              onInspectDate={(dateStr) => {
                setSelectedDate(dateStr);
                setActiveTab('today');
              }}
            />
          )}

          {activeTab === 'rituals' && (
            <RitualsView
              habits={optimisticStore.habits}
              theme={theme}
              onToggleTheme={handleToggleTheme}
              onToggleHabitDay={handleToggleHabitDay}
              onDeleteHabit={handleDeleteHabit}
              onOpenQuickAdd={() => setIsQuickAddOpen(true)}
              onResetSamples={handleResetSamples}
            />
          )}
        </main>
      </div>

      <UndoToast toast={undoToast} onUndo={handleUndo} />

      <BottomDock
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenQuickAdd={() => setIsQuickAddOpen(true)}
      />

      <QuickAddSheet
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
        onAddHabit={handleAddHabit}
      />
    </div>
  );
}
