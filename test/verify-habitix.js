import assert from 'node:assert';
import {
  addDays,
  getDayKey,
  getWeekDaysForDate,
  formatHeaderSubtitle,
} from '../src/utils/date.ts';
import {
  createSampleHabits,
  createInitialSeedStore,
  calculateDayProgress,
  calculateGlobalStreak,
  calculateHabitStreak,
  calculateMomentumPoints,
  getScheduledHabitsForDate,
  getHabitCountForDate,
} from '../src/utils/storage.ts';

console.log('--- Running HabitX TypeScript Core Verification Tests ---');

const today = '2026-12-17';

// 1. Sample 5 habits across binary & counter modes
const habits = createSampleHabits(today);
assert.strictEqual(habits.length, 5, 'Should pre-populate 5 sample habits');
assert(habits.some((h) => h.mode === 'binary'), 'Includes binary habits');
assert(habits.some((h) => h.mode === 'counter' && h.target === 8 && h.unit === 'glasses'), 'Includes Hydration counter habit');
assert(habits.some((h) => h.timeOfDay === 'morning') && habits.some((h) => h.timeOfDay === 'evening'), 'Covers Morning & Evening groups');
console.log('✓ 5 sample habits verified across Binary & Counter modes.');

// 2. Date & 7-day scrubber strip
assert.strictEqual(getDayKey(today), 'thu');
assert.strictEqual(addDays(today, 1), '2026-12-18');
const weekDays = getWeekDaysForDate(today, today);
assert.strictEqual(weekDays.length, 7);
assert.strictEqual(weekDays[0].dayKey, 'mon');
assert.strictEqual(weekDays[6].dayKey, 'sun');
assert(formatHeaderSubtitle(today).includes('Thu'), 'Subtitle includes weekday');
console.log('✓ Date utilities & 7-day scrubber verified.');

// 3. Seeded history & 14-day active streak + velocity calculation
const store = createInitialSeedStore(today);
const todayProgress = calculateDayProgress(store, today);
assert.strictEqual(todayProgress.totalCount, 5);
assert.strictEqual(todayProgress.completedCount, 2, 'Meditation & Stretch completed; Hydration at 6/8');
assert.strictEqual(getHabitCountForDate(store.history, today, 'habit_hydration'), 6);
assert.strictEqual(todayProgress.percentage, 40);

const streaks = calculateGlobalStreak(store, today);
assert(streaks.currentStreak >= 14, '14-day seeded active streak preserved while today is in progress');
assert(streaks.longestStreak >= streaks.currentStreak, 'Longest streak >= current streak');

const meditationStreak = calculateHabitStreak(store, habits[0], today);
assert(meditationStreak >= 15, 'Daily meditation streak reflects today + 14 prior days');

const pts = calculateMomentumPoints(store, today, today);
assert(pts > 0 && pts <= 100, 'Momentum points stay within 0..100');

// 4. Completing Hydration (6 -> 8) & remaining evening habits reaches 100%
store.history[today].counts.habit_hydration = 8;
store.history[today].counts.habit_read = 1;
store.history[today].counts.habit_shutdown = 1;
const fullProg = calculateDayProgress(store, today);
assert.strictEqual(fullProg.percentage, 100);
assert.strictEqual(getScheduledHabitsForDate(habits, '2026-12-19').length, 4, 'Saturday excludes weekday+sun shutdown habit');

console.log('✓ Streaks, quantitative progress, velocity, and momentum points verified.');
console.log('--- ALL HABITX VERIFICATION TESTS PASSED! ---');
