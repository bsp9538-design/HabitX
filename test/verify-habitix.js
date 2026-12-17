import assert from 'node:assert';
import {
  getDefaultTimetableForDay,
  getInitialDefaultTimetable,
  getSampleTimetable,
  getSampleTimetableForDay,
  CATEGORIES,
  DAY_CONFIGS,
  ALL_WEEK_DAYS,
  WEEKDAY_KEYS,
  formatTaskTimeDisplay,
} from '../src/data/timetable.js';
import {
  addDays,
  getDayName,
  getWeekDaysForDate,
} from '../src/utils/dateUtils.js';
import {
  calculateDayProgress,
  calculateConsistencyMetrics,
  calculateStreakStats,
  calculateTaskStreak,
  calculateTaskStreaksMap,
  getTasksForDayFromTimetable,
  getAllTasksForDate,
  addTaskToTimetableDays,
  updateTaskInTimetable,
  updateCustomTaskInRecords,
  deleteTaskFromTimetable,
  clearTimetableDays,
  copyTimetableDay,
  getLinkedDayKeys,
  getAllCategoriesMap,
  calculateWeeklyGoalProgress,
  getHeatmapDays,
  calculateAnalyticsInsights,
  exportAnalyticsCSV,
} from '../src/utils/storage.js';
import {
  parseTimeToMinutes,
  getTaskDurationMinutes,
  sortTasksByTime,
  getNowAndNextTasks,
  detectTimeConflicts,
} from '../src/utils/timeUtils.js';

console.log('--- Running Habitix Automated Verification Tests ---');

// 1. Verify Default Timetable is Empty (no tasks by default) & Sample Timetable Preset
const defaultTimetable = getInitialDefaultTimetable();
ALL_WEEK_DAYS.forEach((dayKey) => {
  assert.strictEqual(defaultTimetable[dayKey].length, 0, `${dayKey} should have 0 default tasks`);
});
for (let i = 0; i < 7; i++) {
  assert.strictEqual(getDefaultTimetableForDay(i).length, 0, `Day index ${i} default should be empty`);
}

const monTasks = getSampleTimetableForDay(1);
const tueTasks = getSampleTimetableForDay(2);
assert.strictEqual(monTasks.length, 11, 'Sample Monday should have 11 routine items');
assert.strictEqual(tueTasks.length, 11, 'Sample Tuesday should have 11 routine items');

const monCollege = monTasks.find((t) => t.id === 'mon_4');
assert.strictEqual(monCollege.startTime, '9:00 AM');
assert.strictEqual(monCollege.endTime, '4:00 PM');
assert.strictEqual(monCollege.title, 'College');
assert.strictEqual(formatTaskTimeDisplay(monCollege), '9:00 AM–4:00 PM');

const monTravel = monTasks.find((t) => t.id === 'mon_3');
assert.strictEqual(monTravel.title, 'Travel to college', 'Morning task must simply be Travel to college');

const monCoding = monTasks.find((t) => t.id === 'mon_8');
assert.strictEqual(monCoding.title, 'Coding Practice', 'Main timetable coding task must be labeled Coding Practice');

// Wednesday (3), Thursday (4) & Friday (5)
const wedTasks = getSampleTimetableForDay(3);
assert.strictEqual(wedTasks.length, 11, 'Sample Wednesday should have 11 items');
const wedCollege = wedTasks.find((t) => t.id === 'wed_4');
assert.strictEqual(wedCollege.time, '9:00 AM–4:50 PM', 'Wed college is 9:00 AM - 4:50 PM');

// Saturday (6)
const satTasks = getSampleTimetableForDay(6);
assert.strictEqual(satTasks.length, 11, 'Sample Saturday should have 11 items');
assert(satTasks.some((t) => t.title === 'Projects / coding'), 'Saturday includes Projects / coding');

// Sunday (0)
const sunTasks = getSampleTimetableForDay(0);
assert.strictEqual(sunTasks.length, 13, 'Sample Sunday should have 13 items');
assert(sunTasks.some((t) => t.title === 'Weekly planning'), 'Sunday includes Weekly planning');
assert(sunTasks.some((t) => t.title === 'Prepare for Monday'), 'Sunday includes Prepare for Monday');

console.log('✓ Empty default timetable & sample routines verified for all 7 days of the week.');

// 2. Verify Categories
assert(CATEGORIES.college, 'College category exists');
assert(CATEGORIES.coding, 'Coding category exists');
assert(CATEGORIES.fitness, 'Fitness category exists');
assert(CATEGORIES.food, 'Food category exists');
assert(CATEGORIES.personal, 'Personal category exists');
assert(CATEGORIES.sleep, 'Sleep category exists');
assert(CATEGORIES.study, 'Study & Reading category exists');
assert(CATEGORIES.work, 'Work & Projects category exists');
assert(CATEGORIES.health, 'Health & Mindfulness category exists');
assert(CATEGORIES.chores, 'Chores & Errands category exists');
assert(CATEGORIES.finance, 'Finance & Admin category exists');
assert(CATEGORIES.social, 'Social & Family category exists');
assert(CATEGORIES.creative, 'Creative & Hobbies category exists');
console.log('✓ All 13 categories verified.');

// 3. Verify Date Arithmetic & Week Strip
const testDate = '2026-10-08'; // Thursday
assert.strictEqual(getDayName(testDate), 'Thursday');
assert.strictEqual(addDays(testDate, 1), '2026-10-09');
assert.strictEqual(addDays(testDate, -1), '2026-10-07');

const weekDays = getWeekDaysForDate(testDate, testDate);
assert.strictEqual(weekDays.length, 7, 'Week days must contain 7 days');
assert.strictEqual(weekDays[0].shortName, 'MON', 'Week starts with Monday');
assert.strictEqual(weekDays[6].shortName, 'SUN', 'Week ends with Sunday');
assert.strictEqual(weekDays[3].shortName, 'THU', 'Thursday is index 3');
assert.strictEqual(weekDays[3].isSelected, true, 'Thursday is selected');
console.log('✓ Date calculation and MON-SUN week strip verified.');

// 4. Verify Custom Timetable Operations (Edit Tasks feature)
const customTimetable = getSampleTimetable();
assert.strictEqual(DAY_CONFIGS.length, 7, 'DAY_CONFIGS contains 7 days');

// A. Edit a task in Monday schedule
const originalTask = customTimetable.monday[7]; // Coding Practice
const updatedTask = {
  ...originalTask,
  title: 'Full Stack Development',
  startTime: '8:30 PM',
  endTime: '10:30 PM',
};
customTimetable.monday[7] = updatedTask;
assert.strictEqual(customTimetable.monday[7].title, 'Full Stack Development');
assert.strictEqual(formatTaskTimeDisplay(customTimetable.monday[7]), '8:30 PM–10:30 PM');
// Crucial: task ID must be preserved
assert.strictEqual(customTimetable.monday[7].id, originalTask.id);

// B. Add a task to Friday schedule
const newTask = {
  id: 'fri_custom_1',
  title: 'Open Source Contribution',
  startTime: '6:00 PM',
  endTime: '7:00 PM',
  category: 'coding',
};
customTimetable.friday.push(newTask);
assert.strictEqual(customTimetable.friday.length, 12);

// C. Reorder tasks in Friday schedule (move custom task from last to first)
const [moved] = customTimetable.friday.splice(11, 1);
customTimetable.friday.splice(0, 0, moved);
assert.strictEqual(customTimetable.friday[0].id, 'fri_custom_1');

// D. Delete a task
customTimetable.friday.splice(0, 1);
assert.strictEqual(customTimetable.friday.length, 11);

// E. Verify custom timetable applies to day progress calculation
const tasksForMon = getAllTasksForDate('2026-10-05', [], customTimetable); // 2026-10-05 is Monday
assert.strictEqual(tasksForMon[7].title, 'Full Stack Development');
assert.strictEqual(getTasksForDayFromTimetable(1, customTimetable).length, 11);

console.log('✓ Custom Timetable operations (Edit, Add, Reorder, Delete) verified.');

// 5. Verify Independent Date Completion & Streak Logic (>= 80% Rule)
const mockRecords = {
  // Day 1 (Monday): 9 / 11 tasks completed = 82% (Qualified!)
  '2026-10-05': {
    completedIds: ['mon_1', 'mon_2', 'mon_3', 'mon_4', 'mon_5', 'mon_6', 'mon_7', 'mon_8', 'mon_9'],
    customTasks: [],
  },
  // Day 2 (Tuesday): 9 / 11 tasks completed = 82% (Qualified!)
  '2026-10-06': {
    completedIds: ['tue_1', 'tue_2', 'tue_3', 'tue_4', 'tue_5', 'tue_6', 'tue_7', 'tue_8', 'tue_9'],
    customTasks: [],
  },
  // Day 3 (Wednesday): 4 / 11 tasks completed = 36% (Not qualified!)
  '2026-10-07': {
    completedIds: ['wed_1', 'wed_2', 'wed_3', 'wed_4'],
    customTasks: [],
  },
};

const progDay1 = calculateDayProgress(mockRecords, '2026-10-05', customTimetable);
assert.strictEqual(progDay1.qualified, true, 'Day 1 is >= 80% so qualified');
assert.strictEqual(progDay1.percentage >= 80, true);

const progDay3 = calculateDayProgress(mockRecords, '2026-10-07', customTimetable);
assert.strictEqual(progDay3.qualified, false, 'Day 3 is < 80% so not qualified');
assert.strictEqual(progDay3.completed, 4);

// Verify that progress on Oct 5 does not bleed into Oct 6 or 7
assert.notStrictEqual(progDay1.completed, progDay3.completed, 'Each calendar date maintains independent completion');

console.log('✓ Independent date completion and >= 80% streak criteria verified.');

// 6. Verify Consistency Metrics
const metrics = calculateConsistencyMetrics(mockRecords, 7, customTimetable);
assert(metrics.totalCompletedAllTime > 0, 'Total completed tasks aggregated');
assert(typeof metrics.codingRate === 'number', 'Coding rate calculated');
assert(typeof metrics.gymRate === 'number', 'Gym rate calculated');
console.log('✓ Habit consistency metrics verified.');

// 7. Verify Multi-Day Scheduling (All Week, Weekdays Mon-Fri, Single Day, Clear)
let blankTimetable = clearTimetableDays(getInitialDefaultTimetable(), ALL_WEEK_DAYS);
ALL_WEEK_DAYS.forEach((dayKey) => {
  assert.strictEqual(blankTimetable[dayKey].length, 0, `${dayKey} should be cleared`);
});

// Add an All Week task (Mon-Sun)
blankTimetable = addTaskToTimetableDays(blankTimetable, ALL_WEEK_DAYS, {
  title: 'Morning Walk',
  startTime: '6:30 AM',
  endTime: '7:00 AM',
  category: 'fitness',
});
ALL_WEEK_DAYS.forEach((dayKey) => {
  assert.strictEqual(blankTimetable[dayKey].length, 1, `All Week task added to ${dayKey}`);
});

// Add a Weekdays-only task (Mon-Fri, excluding Saturday and Sunday)
assert.strictEqual(WEEKDAY_KEYS.length, 5, 'Weekdays preset has 5 days');
assert(!WEEKDAY_KEYS.includes('saturday') && !WEEKDAY_KEYS.includes('sunday'), 'Weekdays excludes Sat & Sun');
blankTimetable = addTaskToTimetableDays(blankTimetable, WEEKDAY_KEYS, {
  title: 'Work / Classes',
  startTime: '9:00 AM',
  endTime: '5:00 PM',
  category: 'college',
});
WEEKDAY_KEYS.forEach((dayKey) => {
  assert.strictEqual(blankTimetable[dayKey].length, 2, `Weekday task added to ${dayKey}`);
});
assert.strictEqual(blankTimetable.saturday.length, 1, 'Saturday should NOT have weekday-only task');
assert.strictEqual(blankTimetable.sunday.length, 1, 'Sunday should NOT have weekday-only task');

// Verify linked days & group update vs single update
const monWorkTask = blankTimetable.monday[1];
const linked = getLinkedDayKeys(blankTimetable, monWorkTask);
assert.strictEqual(linked.length, 5, 'Weekday task should be linked across 5 days');

// Update only Monday
blankTimetable = updateTaskInTimetable(
  blankTimetable,
  'monday',
  monWorkTask.id,
  { title: 'Monday Standup + Classes' },
  'single'
);
assert.strictEqual(blankTimetable.monday[1].title, 'Monday Standup + Classes');
assert.strictEqual(blankTimetable.tuesday[1].title, 'Work / Classes');

// Update all remaining linked days (tue..fri; mon was detached when renamed)
blankTimetable = updateTaskInTimetable(
  blankTimetable,
  'tuesday',
  blankTimetable.tuesday[1].id,
  { title: 'Deep Work' },
  'group'
);
assert.strictEqual(blankTimetable.monday[1].title, 'Monday Standup + Classes');
['tuesday', 'wednesday', 'thursday', 'friday'].forEach((dayKey) => {
  assert.strictEqual(blankTimetable[dayKey][1].title, 'Deep Work');
});

// Delete single day vs group
blankTimetable = deleteTaskFromTimetable(blankTimetable, 'friday', blankTimetable.friday[1].id, 'single');
assert.strictEqual(blankTimetable.friday.length, 1);
assert.strictEqual(blankTimetable.thursday.length, 2);

blankTimetable = deleteTaskFromTimetable(blankTimetable, 'tuesday', blankTimetable.tuesday[1].id, 'group');
['tuesday', 'wednesday', 'thursday', 'friday'].forEach((dayKey) => {
  assert.strictEqual(blankTimetable[dayKey].length, 1, `Remaining task count on ${dayKey}`);
});
blankTimetable = deleteTaskFromTimetable(blankTimetable, 'monday', blankTimetable.monday[1].id, 'single');
assert.strictEqual(blankTimetable.monday.length, 1);

// Add separate single-day task
blankTimetable = addTaskToTimetableDays(blankTimetable, ['sunday'], {
  title: 'Weekly Review',
  startTime: '7:00 PM',
  endTime: '',
  category: 'personal',
});
assert.strictEqual(blankTimetable.sunday.length, 2);
assert.strictEqual(getLinkedDayKeys(blankTimetable, blankTimetable.sunday[1]).length, 0);

console.log('✓ Multi-day scheduling (All Week, Weekdays Mon–Fri, Separate Days, Clear) verified.');

// 8. Verify Task Editing – Apply Changes (Only This Day, All 7 Days, Weekdays Only)
// Using sample timetable (where mon_6..sun_8 are "Gym + shower" without groupId)
let editBoard = getSampleTimetable();
const originalMonGymId = editBoard.monday[5].id;
const originalSatGymId = editBoard.saturday[6].id;

// A. Only This Day -> only Monday changes
editBoard = updateTaskInTimetable(
  editBoard,
  'monday',
  originalMonGymId,
  { startTime: '7:00 AM', endTime: '8:00 AM' },
  'single'
);
assert.strictEqual(editBoard.monday[5].startTime, '7:00 AM');
assert.strictEqual(editBoard.monday[5].id, originalMonGymId, 'Task ID preserved');
assert.strictEqual(editBoard.tuesday[5].startTime, '5:30 PM', 'Tuesday untouched by Only This Day');

// B. Weekdays Only -> Mon-Fri change, Sat & Sun untouched
editBoard = updateTaskInTimetable(
  editBoard,
  'monday',
  originalMonGymId,
  { startTime: '6:00 AM', endTime: '7:00 AM' },
  'weekdays_only'
);
WEEKDAY_KEYS.forEach((dayKey) => {
  assert.strictEqual(editBoard[dayKey][5].startTime, '6:00 AM', `${dayKey} Gym updated`);
  assert.strictEqual(editBoard[dayKey].length, 11, `No duplicate tasks on ${dayKey}`);
});
assert.strictEqual(editBoard.saturday[6].startTime, '5:30 PM', 'Saturday untouched by Weekdays Only');
assert.strictEqual(editBoard.sunday[7].startTime, '5:30 PM', 'Sunday untouched by Weekdays Only');

// C. All 7 Days -> Mon-Sun change, Sat/Sun IDs preserved, unrelated tasks untouched
editBoard = updateTaskInTimetable(
  editBoard,
  'monday',
  originalMonGymId,
  { startTime: '7:30 AM', endTime: '8:30 AM' },
  'all_7_days'
);
assert.strictEqual(editBoard.saturday[6].startTime, '7:30 AM', 'Saturday updated by All 7 Days');
assert.strictEqual(editBoard.saturday[6].id, originalSatGymId, 'Saturday task ID preserved');
assert.strictEqual(editBoard.sunday[7].startTime, '7:30 AM', 'Sunday updated by All 7 Days');

// D. Does NOT create unintended tasks on days where task does not exist
// Remove Gym from Saturday, then edit Monday Gym with All 7 Days -> Saturday must stay without Gym
editBoard = deleteTaskFromTimetable(editBoard, 'saturday', originalSatGymId, 'single');
assert.strictEqual(editBoard.saturday.length, 10);
editBoard = updateTaskInTimetable(
  editBoard,
  'monday',
  originalMonGymId,
  { startTime: '8:00 AM', endTime: '9:00 AM' },
  'all_7_days'
);
assert.strictEqual(editBoard.saturday.length, 10, 'No unintended Gym task created on Saturday');
assert.strictEqual(editBoard.sunday[7].startTime, '8:00 AM');

// E. Does NOT modify unrelated time blocks with same title (Sat 9:00 AM vs 8:10 PM Coding Practice)
editBoard = updateTaskInTimetable(
  editBoard,
  'monday',
  editBoard.monday[7].id, // 8:10 PM Coding Practice
  { startTime: '8:30 PM', endTime: '10:15 PM' },
  'all_7_days'
);
assert.strictEqual(editBoard.saturday[2].startTime, '9:00 AM', 'Morning Saturday Coding Practice untouched');
assert.strictEqual(editBoard.saturday[7].startTime, '8:30 PM', 'Evening Saturday Coding Practice updated');

// F. Week-boundary custom task editing (2026-12-30 Wed spans Dec 28 Mon .. Jan 3 Sun)
let boundaryRecords = {
  '2026-12-28': { completedIds: ['c_mon'], customTasks: [{ id: 'c_mon', title: 'Read', startTime: '9:00 PM', endTime: '', time: '9:00 PM', category: 'personal', isCustom: true }] },
  '2026-12-30': { completedIds: ['c_wed'], customTasks: [{ id: 'c_wed', title: 'Read', startTime: '9:00 PM', endTime: '', time: '9:00 PM', category: 'personal', isCustom: true }] },
  '2027-01-02': { completedIds: [], customTasks: [{ id: 'c_sat', title: 'Read', startTime: '9:00 PM', endTime: '', time: '9:00 PM', category: 'personal', isCustom: true }] },
  '2027-01-03': { completedIds: [], customTasks: [{ id: 'c_sun', title: 'Read', startTime: '9:00 PM', endTime: '', time: '9:00 PM', category: 'personal', isCustom: true }] },
  // Tuesday 2026-12-29 intentionally has NO 'Read' task
};
boundaryRecords = updateCustomTaskInRecords(boundaryRecords, '2026-12-30', 'c_wed', { startTime: '9:30 PM' }, 'weekdays_only');
assert.strictEqual(boundaryRecords['2026-12-28'].customTasks[0].startTime, '9:30 PM', 'Mon Dec 28 updated across month boundary');
assert.strictEqual(boundaryRecords['2026-12-30'].customTasks[0].startTime, '9:30 PM', 'Wed Dec 30 updated');
assert.strictEqual(boundaryRecords['2026-12-29'], undefined, 'Tue Dec 29 not created');
assert.strictEqual(boundaryRecords['2027-01-02'].customTasks[0].startTime, '9:00 PM', 'Sat Jan 2 untouched by Weekdays Only');
assert.strictEqual(boundaryRecords['2027-01-03'].customTasks[0].startTime, '9:00 PM', 'Sun Jan 3 untouched by Weekdays Only');

boundaryRecords = updateCustomTaskInRecords(boundaryRecords, '2026-12-30', 'c_wed', { startTime: '10:00 PM' }, 'all_7_days');
assert.strictEqual(boundaryRecords['2027-01-02'].customTasks[0].startTime, '10:00 PM', 'Sat Jan 2 updated across year boundary');
assert.strictEqual(boundaryRecords['2027-01-03'].customTasks[0].startTime, '10:00 PM', 'Sun Jan 3 updated across year boundary');
assert.deepStrictEqual(boundaryRecords['2026-12-30'].completedIds, ['c_wed'], 'Completion status preserved after edits');

console.log('✓ Task Editing (Only This Day, All 7 Days, Weekdays Only, week boundaries) verified.');

// 9. Verify Individual Task Streaks & Unscheduled Day Streak Behavior
let streakBoard = clearTimetableDays(getInitialDefaultTimetable(), ALL_WEEK_DAYS);
// Gym scheduled Mon-Fri ONLY (unscheduled on Sat & Sun)
streakBoard = addTaskToTimetableDays(streakBoard, WEEKDAY_KEYS, {
  title: 'Gym',
  startTime: '6:00 AM',
  endTime: '7:00 AM',
  category: 'fitness',
});
// Meditation scheduled All 7 Days
streakBoard = addTaskToTimetableDays(streakBoard, ALL_WEEK_DAYS, {
  title: 'Meditation',
  startTime: '7:30 AM',
  endTime: '7:45 AM',
  category: 'personal',
});

// Week: Mon 2026-10-05 .. Mon 2026-10-12
const streakRecords = {
  '2026-10-05': { completedIds: [streakBoard.monday[0].id, streakBoard.monday[1].id], customTasks: [] }, // Mon: both done
  '2026-10-06': { completedIds: [streakBoard.tuesday[0].id, streakBoard.tuesday[1].id], customTasks: [] }, // Tue: both done
  '2026-10-07': { completedIds: [streakBoard.wednesday[0].id], customTasks: [] }, // Wed: Gym done, Meditation MISSED
  '2026-10-08': { completedIds: [streakBoard.thursday[0].id, streakBoard.thursday[1].id], customTasks: [] }, // Thu: both done
  '2026-10-09': { completedIds: [streakBoard.friday[0].id, streakBoard.friday[1].id], customTasks: [] }, // Fri: both done
  '2026-10-10': { completedIds: [streakBoard.saturday[0].id], customTasks: [] }, // Sat: Gym unscheduled, Meditation done
  '2026-10-11': { completedIds: [streakBoard.sunday[0].id], customTasks: [] }, // Sun: Gym unscheduled, Meditation done
  // Mon 2026-10-12 (today): neither checked yet
};

const gymStreak = calculateTaskStreak(streakRecords, streakBoard.monday[0], streakBoard, '2026-10-12');
assert.strictEqual(gymStreak.currentStreak, 5, 'Gym streak across Mon-Fri stays 5 over unscheduled Sat & Sun');
assert.strictEqual(gymStreak.bestStreak, 5, 'Gym best streak is 5');

const medStreak = calculateTaskStreak(streakRecords, streakBoard.monday[1], streakBoard, '2026-10-12');
assert.strictEqual(medStreak.currentStreak, 4, 'Meditation missed Wed -> current streak is Thu,Fri,Sat,Sun = 4');
assert.strictEqual(medStreak.bestStreak, 4, 'Meditation best streak is 4');

// Also verify single-pass map matches individual calculation
const streakMap = calculateTaskStreaksMap(streakRecords, streakBoard.monday, streakBoard, '2026-10-12');
assert.strictEqual(streakMap[streakBoard.monday[0].id].currentStreak, 5);
assert.strictEqual(streakMap[streakBoard.monday[1].id].currentStreak, 4);

// Verify overall streak does NOT break on unscheduled days (total === 0)
let weekendOffBoard = clearTimetableDays(getInitialDefaultTimetable(), ALL_WEEK_DAYS);
weekendOffBoard = addTaskToTimetableDays(weekendOffBoard, WEEKDAY_KEYS, {
  title: 'Study',
  startTime: '9:00 AM',
  endTime: '11:00 AM',
  category: 'college',
});
const overallRecords = {
  '2026-10-08': { completedIds: [weekendOffBoard.thursday[0].id], customTasks: [] },
  '2026-10-09': { completedIds: [weekendOffBoard.friday[0].id], customTasks: [] },
  // Sat 10-10 & Sun 10-11 have 0 scheduled tasks
};
const overallStats = calculateStreakStats(overallRecords, weekendOffBoard, '2026-10-12');
assert.strictEqual(overallStats.currentStreak, 2, 'Overall streak survives unscheduled weekend');
assert.strictEqual(overallStats.bestStreak, 2, 'Overall best streak stays accurate');

// Verify empty timetable yields empty categories in consistency metrics
const emptyBoard = clearTimetableDays(getInitialDefaultTimetable(), ALL_WEEK_DAYS);
const emptyConsistency = calculateConsistencyMetrics({}, 14, emptyBoard);
assert.strictEqual(emptyConsistency.categories.length, 0, 'Empty timetable has 0 consistency categories');

console.log('✓ Individual task streaks & unscheduled-day streak rules verified.');

// 10. Verify Time Utils (parse, duration, sort by time, Now / Up Next)
assert.strictEqual(parseTimeToMinutes('7:00 AM'), 420);
assert.strictEqual(parseTimeToMinutes('8:10 PM'), 1210);
assert.strictEqual(parseTimeToMinutes('16:30'), 990);
assert.strictEqual(parseTimeToMinutes('Anytime'), null);

const timedTasks = [
  { id: 't3', title: 'Dinner', startTime: '8:00 PM', endTime: '8:30 PM', time: '8:00 PM–8:30 PM' },
  { id: 't4', title: 'Read', startTime: '', endTime: '', time: 'Anytime' },
  { id: 't1', title: 'Wake up', startTime: '7:00 AM', endTime: '', time: '7:00 AM' },
  { id: 't2', title: 'Study', startTime: '9:00 AM', endTime: '10:30 AM', time: '9:00–10:30 AM' },
];
const sortedTimed = sortTasksByTime(timedTasks);
assert.deepStrictEqual(sortedTimed.map((t) => t.id), ['t1', 't2', 't3', 't4'], 'Tasks sorted chronologically with Anytime last');
assert.strictEqual(getTaskDurationMinutes(timedTasks[3]), 90, '9:00 AM–10:30 AM = 90 mins');

// At 9:30 AM, Study (t2) is Now and Dinner (t3) is Up Next
const { nowTask, nextTask } = getNowAndNextTasks(timedTasks, new Set(['t1']), new Date(2026, 9, 8, 9, 30));
assert.strictEqual(nowTask.id, 't2', 'Study is currently active at 9:30 AM');
assert.strictEqual(nextTask.id, 't3', 'Dinner is Up Next');

// 11. Verify Rest Day, Heatmap, Custom Categories, Notes/Subtasks, Weekly Goals
let extrasBoard = addTaskToTimetableDays(getInitialDefaultTimetable(), WEEKDAY_KEYS, {
  title: 'Workout',
  startTime: '6:00 AM',
  endTime: '7:00 AM',
  category: 'cat_custom_1',
  notes: 'Push day',
  subtasks: [{ id: 's1', title: 'Warmup' }, { id: 's2', title: 'Bench Press' }],
});
assert.strictEqual(extrasBoard.monday[0].notes, 'Push day');
assert.strictEqual(extrasBoard.monday[0].subtasks.length, 2);

const mergedCats = getAllCategoriesMap([
  { id: 'cat_custom_1', label: 'Calisthenics', icon: '🤸', accent: '#62B6B7' },
]);
assert.strictEqual(mergedCats.cat_custom_1.label, 'Calisthenics');

// Rest Day protects streak even on a scheduled missed day
const restDayRecords = {
  '2026-10-05': { completedIds: [extrasBoard.monday[0].id], customTasks: [] }, // Mon done
  '2026-10-06': { completedIds: [], customTasks: [], isRestDay: true }, // Tue Rest Day
  '2026-10-07': { completedIds: [extrasBoard.wednesday[0].id], customTasks: [] }, // Wed done
};
const restOverall = calculateStreakStats(restDayRecords, extrasBoard, '2026-10-07');
assert.strictEqual(restOverall.currentStreak, 2, 'Rest day preserves overall streak across Tue');
const restTask = calculateTaskStreak(restDayRecords, extrasBoard.monday[0], extrasBoard, '2026-10-07');
assert.strictEqual(restTask.currentStreak, 2, 'Rest day preserves individual task streak across Tue');

// 35-day heatmap
const heatmap = getHeatmapDays(restDayRecords, 5, extrasBoard, '2026-10-07');
assert.strictEqual(heatmap.length, 35, '5-week heatmap has 35 days');
const tueCell = heatmap.find((d) => d.dateStr === '2026-10-06');
assert.strictEqual(tueCell.level, -1, 'Rest day gets level -1');

// Flexible Weekly Goals (e.g. 3x/week)
const goals = [{ id: 'g1', title: 'Read 30m', targetPerWeek: 3, category: 'study' }];
const goalRecords = {
  '2026-10-05': { completedGoalIds: ['g1'] },
  '2026-10-07': { completedGoalIds: ['g1'] },
};
const goalProgress = calculateWeeklyGoalProgress(goalRecords, goals, '2026-10-07');
assert.strictEqual(goalProgress[0].completedCount, 2);
assert.strictEqual(goalProgress[0].targetPerWeek, 3);
assert.strictEqual(goalProgress[0].achieved, false);
assert.strictEqual(goalProgress[0].doneOnSelectedDate, true);

console.log('✓ Time utils, Rest Days, Heatmap, Custom Categories, Notes/Subtasks, & Weekly Goals verified.');

// 12. Verify Conflict Detection, Copy Day, Custom Streak Threshold, & Analytics Insights/CSV
const conflictTasks = [
  { id: 'c1', title: 'Wake up', startTime: '7:00 AM', endTime: '' },
  { id: 'c2', title: 'Breakfast', startTime: '7:00 AM', endTime: '8:30 AM' },
  { id: 'c3', title: 'Overlap Task', startTime: '8:00 AM', endTime: '9:00 AM' },
];
const { conflictingIds, pairs } = detectTimeConflicts(conflictTasks);
assert.strictEqual(conflictingIds.has('c1'), false, 'Point-in-time milestone does not falsely conflict');
assert.strictEqual(conflictingIds.has('c2'), true, 'Breakfast conflicts with Overlap Task');
assert.strictEqual(conflictingIds.has('c3'), true);
assert.strictEqual(pairs.length, 1);

let copyBoard = addTaskToTimetableDays(getInitialDefaultTimetable(), ['monday'], {
  title: 'Morning Sprint',
  startTime: '8:00 AM',
  endTime: '10:00 AM',
  category: 'coding',
});
copyBoard = copyTimetableDay(copyBoard, 'monday', ['tuesday', 'wednesday']);
assert.strictEqual(copyBoard.tuesday.length, 1);
assert.strictEqual(copyBoard.wednesday.length, 1);
assert.notStrictEqual(copyBoard.tuesday[0].id, copyBoard.monday[0].id, 'Copied task has unique per-day ID');

// Custom threshold: 75% passes at 70% threshold, fails at 80% threshold
const prog70 = calculateDayProgress(
  { '2026-10-05': { completedIds: ['a', 'b', 'c'], customTasks: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }] } },
  '2026-10-05',
  getInitialDefaultTimetable(),
  70
);
assert.strictEqual(prog70.percentage, 75);
assert.strictEqual(prog70.qualified, true, '75% qualifies under 70% threshold');

const insights = calculateAnalyticsInsights(restDayRecords, extrasBoard, 3, 80, '2026-10-07');
assert.strictEqual(insights.bestDayAvg, 100);
assert.strictEqual(insights.activeDaysCount, 2);

const csvOut = exportAnalyticsCSV(restDayRecords, extrasBoard, 3, 80, '2026-10-07');
assert(csvOut.startsWith('Date,Day,Completed,Total,Completion %,Qualified,Rest Day,Focus Minutes'));
assert(csvOut.includes('2026-10-06,Tuesday,0,1,0%,No,Yes,0'));

console.log('✓ Conflict detection, Copy Day, Custom Streak Threshold, & Analytics CSV verified.');

console.log('\n--- ALL VERIFICATION TESTS PASSED SUCCESSFULLY! ---');
