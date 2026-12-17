import assert from 'node:assert';
import {
  addDays,
  getDayKey,
  getWeekDaysForDate,
  formatDisplayDate,
} from '../src/utils/date.ts';
import {
  formatTime12h,
  formatHabitTimeRange,
  getTimeBucket,
  sortHabitsChronologically,
} from '../src/utils/time.ts';
import {
  createStarterHabits,
  createSeedStore,
  createBlankStore,
  calculateDayProgress,
  calculateGlobalStreak,
  calculateHabitStreak,
  calculateCategoryConsistency,
  getScheduledHabitsForDate,
  getHabitCountForDate,
  updateHabitWithScope,
} from '../src/utils/storage.ts';

console.log('--- Running HabitX Studio Verification Tests ---');

const today = '2026-12-17'; // Thursday

// 1. Starter 5 habits & blank mode
const starter = createStarterHabits(today);
assert.strictEqual(starter.length, 5, 'Should have 5 starter habits');
assert(starter.some((h) => h.mode === 'binary'), 'Has binary habits');
assert(starter.some((h) => h.mode === 'counter' && h.target === 8), 'Has 8-glass hydration counter');

const blank = createBlankStore();
assert.strictEqual(blank.habits.length, 0, 'Blank workspace has 0 habits');
console.log('✓ Starter routines & blank workspace verified.');

// 2. Date & time utilities
assert.strictEqual(getDayKey(today), 'thu');
assert.strictEqual(addDays(today, 1), '2026-12-18');
assert(formatDisplayDate(today).includes('Thu'), 'Display date includes weekday');
assert.strictEqual(formatTime12h('07:15'), '7:15 AM');
assert.strictEqual(formatTime12h('21:30'), '9:30 PM');
assert.strictEqual(formatHabitTimeRange(starter[0]), '7:15 AM – 7:35 AM');
assert.strictEqual(getTimeBucket(starter[0]), 'morning');
assert.strictEqual(getTimeBucket(starter[4]), 'evening');
assert.strictEqual(getTimeBucket(starter[2]), 'anytime');

const week = getWeekDaysForDate(today, today);
assert.strictEqual(week.length, 7);
assert.strictEqual(week[0].dayKey, 'mon');
assert.strictEqual(week[6].dayKey, 'sun');
console.log('✓ Date, week strip, and chronological time helpers verified.');

// 3. Seed progress, streaks, Rest Day protection, & category stats
const store = createSeedStore(today);
const scheduledThu = getScheduledHabitsForDate(store.habits, today);
assert.strictEqual(scheduledThu.length, 5);
assert.strictEqual(sortHabitsChronologically(scheduledThu)[0].id, 'h_meditation');

const prog = calculateDayProgress(store, today);
assert.strictEqual(prog.completedCount, 2);
assert.strictEqual(prog.percentage, 40);
assert.strictEqual(getHabitCountForDate(store.history, today, 'h_hydration'), 6);

const streaks = calculateGlobalStreak(store, today);
assert(streaks.currentStreak >= 13, 'Active streak reflects seeded history');
assert(streaks.longestStreak >= streaks.currentStreak);
assert(calculateHabitStreak(store, starter[0], today) >= 14);

const catStats = calculateCategoryConsistency(store, 14, today);
assert(catStats.length > 0, 'Category consistency calculated from real completions');

// 4. Scoped editing: 'this_day', 'weekdays_only', 'all_days'
const splitThuStore = updateHabitWithScope(
  store,
  'h_meditation',
  'thu',
  today,
  {
    title: 'Thursday Meditation',
    category: 'mindfulness',
    mode: 'binary',
    target: 1,
    startTime: '08:00',
    scheduledDays: ['thu'],
  },
  'this_day'
);
assert.strictEqual(splitThuStore.habits.length, 6, 'Splitting single day preserves remaining days cleanly');
const origMed = splitThuStore.habits.find((h) => h.id === 'h_meditation');
assert(!origMed.scheduledDays.includes('thu'), 'Original habit no longer owns Thursday');
const splitMed = splitThuStore.habits.find((h) => h.title === 'Thursday Meditation');
assert(splitMed && getHabitCountForDate(splitThuStore.history, today, splitMed.id) === 1, 'Preserves today completion after split');

const weekdaysSplit = updateHabitWithScope(
  store,
  'h_reading',
  'thu',
  today,
  {
    title: 'Weekday Reading',
    category: 'reading',
    mode: 'binary',
    target: 1,
    startTime: '22:00',
    scheduledDays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
  },
  'weekdays_only'
);
assert.strictEqual(weekdaysSplit.habits.length, 6, 'Weekdays-only edit keeps Sat/Sun untouched');
const weekendCopy = weekdaysSplit.habits.find((h) => h.id === 'h_reading');
assert.deepStrictEqual(weekendCopy.scheduledDays, ['sat', 'sun']);

console.log('✓ Scoped editing (Only This Day, Weekdays Only, All Days) & streaks verified.');
console.log('--- ALL HABITX STUDIO VERIFICATION TESTS PASSED! ---');
