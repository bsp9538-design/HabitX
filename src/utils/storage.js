import {
  getInitialDefaultTimetable,
  getSampleTimetable,
  CATEGORIES,
  DAY_KEYS,
  ALL_WEEK_DAYS,
  WEEKDAY_KEYS,
  formatTaskTimeDisplay,
} from '../data/timetable.js';
import { getDayIndex, getDayName, getTodayISO, addDays, getWeekDaysForDate } from './dateUtils.js';

const STORAGE_KEY = 'habitix_records_v1';
const TIMETABLE_STORAGE_KEY = 'habitix_custom_timetable_v1';
const CUSTOM_CATEGORIES_KEY = 'habitix_custom_categories_v1';
const WEEKLY_GOALS_KEY = 'habitix_weekly_goals_v1';
const REMINDER_PREFS_KEY = 'habitix_reminder_prefs_v1';
const STREAK_THRESHOLD_KEY = 'habitix_streak_threshold_v1';
const EFFECTS_PREFS_KEY = 'habitix_effects_prefs_v1';
const DEADLINES_KEY = 'habitix_deadlines_v1';
const THEME_KEY = 'habitix_theme';
const NOTIFICATIONS_KEY = 'habitix_notifications';

/**
 * Load all stored records from localStorage
 */
export function getStoredRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (err) {
    console.error('Failed to read habitix records from localStorage:', err);
    return {};
  }
}

/**
 * Save all records to localStorage
 */
export function saveRecords(records) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch (err) {
    console.error('Failed to save habitix records to localStorage:', err);
  }
}

/**
 * Load customized timetable from localStorage or initialize with defaults
 */
export function getStoredTimetable() {
  try {
    const raw = localStorage.getItem(TIMETABLE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        // Ensure all 7 days exist
        const initial = getInitialDefaultTimetable();
        let complete = true;
        DAY_KEYS.forEach((k) => {
          if (!Array.isArray(parsed[k])) {
            parsed[k] = initial[k];
            complete = false;
          }
        });
        if (!complete) {
          saveStoredTimetable(parsed);
        }
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to read custom timetable from localStorage:', err);
  }

  // A first installation starts with editable examples. Never seed existing records.
  const defaults = getInitialDefaultTimetable();
  if (!Object.keys(getStoredRecords()).length) {
    defaults.startedOn=getTodayISO();
    const starter = [
      ['Morning walk','fitness','7:00 AM','7:30 AM'],
      ['Breakfast','food','8:00 AM','8:30 AM'],
      ['Deep work','coding','9:00 AM','11:00 AM'],
      ['Read a book','study','5:00 PM','5:30 PM'],
      ['Evening workout','fitness','6:00 PM','7:00 PM'],
      ['Write in journal','creative','9:30 PM','9:45 PM']
    ];
    for (const day of DAY_KEYS) defaults[day]=starter.map(([title,category,startTime,endTime],i)=>({
      id:day+'_starter_'+i,groupId:'starter_'+i,title,category,startTime,endTime,time:startTime+'–'+endTime
    }));
  }
  saveStoredTimetable(defaults);
  return defaults;
}

/**
 * Save customized timetable to localStorage
 */
export function saveStoredTimetable(timetable) {
  try {
    localStorage.setItem(TIMETABLE_STORAGE_KEY, JSON.stringify(timetable));
  } catch (err) {
    console.error('Failed to save custom timetable to localStorage:', err);
  }
}

/**
 * Restore default timetable (empty by default) without deleting checklist history
 */
export function restoreDefaultTimetable() {
  const defaults = getInitialDefaultTimetable();
  saveStoredTimetable(defaults);
  return defaults;
}

/**
 * Load the optional sample student timetable preset
 */
export function loadSampleTimetable() {
  const sample = getSampleTimetable();
  saveStoredTimetable(sample);
  return sample;
}

/**
 * Return all day keys in a timetable that contain a task sharing the given task's groupId
 */
export function getLinkedDayKeys(timetable, task) {
  if (!timetable || !task?.groupId) return [];
  return ALL_WEEK_DAYS.filter((dayKey) =>
    (timetable[dayKey] || []).some((t) => t.groupId === task.groupId)
  );
}

/**
 * Add a task across one or more days of the week in a timetable object.
 * Multi-day additions share a groupId while keeping unique per-day IDs.
 */
export function addTaskToTimetableDays(timetable, dayKeys, taskData) {
  const validDays = [...new Set(dayKeys)].filter((k) => ALL_WEEK_DAYS.includes(k));
  if (validDays.length === 0) return timetable;

  const timestamp = Date.now();
  const groupId = validDays.length > 1
    ? `grp_${timestamp}_${Math.random().toString(36).slice(2, 6)}`
    : undefined;

  const next = { ...timetable };
  validDays.forEach((dayKey) => {
    const newTask = {
      id: `${dayKey}_task_${timestamp}_${Math.random().toString(36).slice(2, 6)}`,
      ...(groupId ? { groupId } : {}),
      title: taskData.title.trim(),
      startTime: taskData.startTime?.trim() || '',
      endTime: taskData.endTime?.trim() || '',
      time: formatTaskTimeDisplay(taskData),
      category: taskData.category || 'personal',
      ...(taskData.notes?.trim() ? { notes: taskData.notes.trim() } : {}),
      ...(Array.isArray(taskData.subtasks) && taskData.subtasks.length > 0
        ? { subtasks: taskData.subtasks }
        : {}),
    };
    next[dayKey] = [...(next[dayKey] || []), newTask];
  });

  return next;
}

/**
 * Find matching task ID(s) on another day without touching unrelated tasks.
 * Priority: exact groupId -> normalized title (+ startTime disambiguation if multiple).
 */
export function findMatchingTaskIdsInDay(dayTasks, referenceTask) {
  if (!Array.isArray(dayTasks) || !referenceTask) return [];

  if (referenceTask.groupId) {
    const byGroup = dayTasks.filter((t) => t.groupId === referenceTask.groupId);
    if (byGroup.length > 0) {
      return byGroup.map((t) => t.id);
    }
  }

  const refTitle = (referenceTask.title || '').trim().toLowerCase();
  if (!refTitle) return [];

  const byTitle = dayTasks.filter(
    (t) => (t.title || '').trim().toLowerCase() === refTitle
  );
  if (byTitle.length <= 1) {
    return byTitle.map((t) => t.id);
  }

  // Multiple tasks with the same title on this day (e.g. morning & evening Coding Practice)
  const refStart = (referenceTask.startTime || '').trim().toLowerCase();
  const byStart = byTitle.filter(
    (t) => (t.startTime || '').trim().toLowerCase() === refStart
  );
  if (byStart.length > 0) {
    return [byStart[0].id];
  }

  return refStart === '' ? [byTitle[0].id] : [];
}

/**
 * Preview which day keys will be affected by an edit scope ('single' | 'all_7_days' | 'weekdays_only')
 */
export function getMatchingTaskDayKeys(timetable, dayKey, task, scope = 'single') {
  if (!timetable || !task) return [];
  if (scope === 'single') return [dayKey];

  const targetDays = scope === 'weekdays_only' ? WEEKDAY_KEYS : ALL_WEEK_DAYS;
  return targetDays.filter((k) => {
    if (k === dayKey) return true;
    return findMatchingTaskIdsInDay(timetable[k] || [], task).length > 0;
  });
}

/**
 * Update a timetable task according to scope:
 * - 'single': Only This Day
 * - 'all_7_days': All 7 Days (Mon-Sun) where matching task exists
 * - 'weekdays_only': Weekdays Only (Mon-Fri) where matching task exists, leaving Sat/Sun untouched
 * - 'group': All linked days sharing groupId
 */
export function updateTaskInTimetable(timetable, dayKey, taskId, updatedFields, scope = 'single') {
  const dayTasks = timetable[dayKey] || [];
  const targetTask = dayTasks.find((t) => t.id === taskId);
  if (!targetTask) return timetable;

  const applyUpdate = (task, clearGroup = false) => {
    const merged = { ...task, ...updatedFields };
    if (clearGroup) {
      delete merged.groupId;
    }
    return {
      ...merged,
      time: formatTaskTimeDisplay(merged),
    };
  };

  if (scope === 'single') {
    const titleChanged =
      updatedFields.title !== undefined &&
      updatedFields.title.trim().toLowerCase() !== (targetTask.title || '').trim().toLowerCase();

    return {
      ...timetable,
      [dayKey]: dayTasks.map((t) =>
        t.id === taskId ? applyUpdate(t, titleChanged) : t
      ),
    };
  }

  if (scope === 'group' && targetTask.groupId) {
    const next = { ...timetable };
    ALL_WEEK_DAYS.forEach((k) => {
      next[k] = (next[k] || []).map((t) =>
        t.groupId === targetTask.groupId ? applyUpdate(t) : t
      );
    });
    return next;
  }

  const targetDays = scope === 'weekdays_only' ? WEEKDAY_KEYS : ALL_WEEK_DAYS;
  const next = { ...timetable };

  targetDays.forEach((k) => {
    const list = next[k] || [];
    if (k === dayKey) {
      next[k] = list.map((t) => (t.id === taskId ? applyUpdate(t) : t));
      return;
    }

    const matchedIds = new Set(findMatchingTaskIdsInDay(list, targetTask));
    if (matchedIds.size === 0) {
      return; // Do not create unintended tasks on days where the task does not exist
    }

    next[k] = list.map((t) => (matchedIds.has(t.id) ? applyUpdate(t) : t));
  });

  return next;
}

/**
 * Update a one-off custom task in records across:
 * - 'single': Only selectedDate
 * - 'all_7_days': Mon-Sun of selectedDate's week (where matching task exists)
 * - 'weekdays_only': Mon-Fri of selectedDate's week (where matching task exists; Sat/Sun untouched)
 */
export function updateCustomTaskInRecords(records, selectedDate, taskId, updatedFields, scope = 'single') {
  const currentRecord = getRecordForDate(records, selectedDate);
  const targetTask = (currentRecord.customTasks || []).find((t) => t.id === taskId);
  if (!targetTask) return records;

  const applyUpdate = (task) => {
    const merged = { ...task, ...updatedFields };
    return {
      ...merged,
      time: formatTaskTimeDisplay(merged),
    };
  };

  if (scope === 'single') {
    return {
      ...records,
      [selectedDate]: {
        ...currentRecord,
        customTasks: (currentRecord.customTasks || []).map((t) =>
          t.id === taskId ? applyUpdate(t) : t
        ),
      },
    };
  }

  const weekDays = getWeekDaysForDate(selectedDate, selectedDate);
  const targetDates = (
    scope === 'weekdays_only'
      ? weekDays.filter((d) => d.dayIndex >= 1 && d.dayIndex <= 5)
      : weekDays
  ).map((d) => d.dateStr);

  const next = { ...records };
  targetDates.forEach((dateStr) => {
    const rec = next[dateStr];
    if (!rec || !Array.isArray(rec.customTasks) || rec.customTasks.length === 0) {
      return;
    }

    if (dateStr === selectedDate) {
      next[dateStr] = {
        ...rec,
        customTasks: rec.customTasks.map((t) => (t.id === taskId ? applyUpdate(t) : t)),
      };
      return;
    }

    const matchedIds = new Set(findMatchingTaskIdsInDay(rec.customTasks, targetTask));
    if (matchedIds.size === 0) return;

    next[dateStr] = {
      ...rec,
      customTasks: rec.customTasks.map((t) => (matchedIds.has(t.id) ? applyUpdate(t) : t)),
    };
  });

  return next;
}

/**
 * Delete a timetable task either from a single day or across all linked days sharing groupId
 */
export function deleteTaskFromTimetable(timetable, dayKey, taskId, scope = 'single') {
  const dayTasks = timetable[dayKey] || [];
  const targetTask = dayTasks.find((t) => t.id === taskId);

  if (scope === 'group' && targetTask?.groupId) {
    const next = { ...timetable };
    ALL_WEEK_DAYS.forEach((k) => {
      next[k] = (next[k] || []).filter((t) => t.groupId !== targetTask.groupId);
    });
    return next;
  }

  return {
    ...timetable,
    [dayKey]: dayTasks.filter((t) => t.id !== taskId),
  };
}

/**
 * Clear tasks for the given days (defaults to all 7 days)
 */
export function clearTimetableDays(timetable, dayKeys = ALL_WEEK_DAYS) {
  const next = { ...timetable };
  dayKeys.forEach((k) => {
    if (ALL_WEEK_DAYS.includes(k)) {
      next[k] = [];
    }
  });
  return next;
}

/**
 * Copy all tasks from sourceDayKey to each targetDayKey with fresh unique IDs
 */
export function copyTimetableDay(timetable, sourceDayKey, targetDayKeys = []) {
  const sourceTasks = timetable[sourceDayKey] || [];
  const validTargets = [...new Set(targetDayKeys)].filter(
    (k) => ALL_WEEK_DAYS.includes(k) && k !== sourceDayKey
  );
  if (validTargets.length === 0) return timetable;

  const timestamp = Date.now();
  const next = { ...timetable };
  validTargets.forEach((dayKey) => {
    next[dayKey] = sourceTasks.map((t, idx) => {
      const cloned = {
        ...t,
        id: `${dayKey}_copy_${timestamp}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
      };
      delete cloned.groupId;
      return cloned;
    });
  });

  return next;
}

/**
 * Get timetable tasks for a specific day of the week index (0 = Sun, 1 = Mon ... 6 = Sat)
 */
export function getTasksForDayFromTimetable(dayIndex, timetable = null) {
  const currentTimetable = timetable || getStoredTimetable();
  const dayKey = DAY_KEYS[dayIndex] || 'monday';
  return currentTimetable[dayKey] || [];
}

/**
 * Get data record for a specific date
 */
export function getRecordForDate(records, dateStr) {
  return records[dateStr] || { completedIds: [], customTasks: [] };
}

/**
 * Combine customized timetable tasks and date-specific custom tasks for a specific date
 */
export function getAllTasksForDate(dateStr, customTasks = [], timetable = null) {
  const current = timetable || getStoredTimetable();
  const key = DAY_KEYS[getDayIndex(dateStr)];
  if (current.startedOn && dateStr < current.startedOn) return [...customTasks];
  const saved = current.previousDays?.[key]?.find(version => dateStr < version.until);
  return [...(saved ? saved.tasks : current[key] || []), ...customTasks];
}

// Save only the weekdays that changed, at most once per day. An entry's
// exclusive end date keeps earlier checklists stable through later edits.
export function preservePastSchedule(before, after, date = getTodayISO()) {
  const previousDays = {...before.previousDays};
  for (const day of DAY_KEYS) {
    const versions = previousDays[day] || [];
    if (before.startedOn >= date || versions.at(-1)?.until >= date) continue;
    if (before[day] === after[day] || JSON.stringify(before[day]) === JSON.stringify(after[day])) continue;
    previousDays[day] = [...versions,{until:date,tasks:before[day] || []}];
  }
  return {...after,startedOn:before.startedOn,previousDays};
}

/**
 * Calculate completion status for a given date
 */
export function calculateDayProgress(records, dateStr, timetable = null, threshold = 80) {
  const record = getRecordForDate(records, dateStr);
  const tasks = getAllTasksForDate(dateStr, record.customTasks || [], timetable);
  const total = tasks.length;
  const isRestDay = Boolean(record.isRestDay);

  if (total === 0) {
    return { total: 0, completed: 0, percentage: 0, qualified: false, isRestDay };
  }

  const completedSet = new Set(record.completedIds || []);
  const completed = tasks.filter((t) => completedSet.has(t.id)).length;
  const percentage = Math.round((completed / total) * 100);
  const qualified = percentage >= threshold;

  return {
    total,
    completed,
    percentage,
    qualified,
    isRestDay,
  };
}

/**
 * Calculate current streak and best streak
 * A day qualifies when completion percentage >= threshold (default 80%).
 * Unscheduled days (0 tasks scheduled) and marked Rest Days do NOT break streaks.
 */
export function calculateStreakStats(records, timetable = null, todayOverride = null, threshold = 80) {
  const todayStr = todayOverride || getTodayISO();
  const todayProgress = calculateDayProgress(records, todayStr, timetable, threshold);
  const recordedDates = Object.keys(records).sort();

  let tempStreak = 0;
  let bestStreak = 0;

  if (recordedDates.length > 0) {
    const earliestDate = recordedDates[0];
    let d = earliestDate;
    while (d <= todayStr) {
      const prog = calculateDayProgress(records, d, timetable, threshold);
      if (prog.isRestDay || prog.total === 0) {
        // Rest Day or unscheduled day: preserve existing streak without breaking
        if (prog.qualified && prog.total > 0) {
          tempStreak++;
          if (tempStreak > bestStreak) bestStreak = tempStreak;
        }
      } else if (prog.qualified) {
        tempStreak++;
        if (tempStreak > bestStreak) {
          bestStreak = tempStreak;
        }
      } else if (d < todayStr) {
        // Missed scheduled day in the past breaks the streak
        tempStreak = 0;
      }
      d = addDays(d, 1);
    }
  }

  return {
    currentStreak: tempStreak,
    bestStreak,
    todayQualified: todayProgress.qualified,
  };
}

/**
 * Calculate individual streaks for a list of tasks in a single pass over recorded history.
 * - Completed scheduled task -> increments streak
 * - Missed past scheduled task -> breaks streak
 * - Unscheduled day for that task -> does NOT break streak
 */
export function calculateTaskStreaksMap(records, tasks = [], timetable = null, todayOverride = null) {
  const result = {};
  if (!Array.isArray(tasks) || tasks.length === 0) return result;

  tasks.forEach((task) => {
    result[task.id] = { currentStreak: 0, bestStreak: 0, completedCount: 0 };
  });

  const recordedDates = Object.keys(records).sort();
  if (recordedDates.length === 0) return result;

  const todayStr = todayOverride || getTodayISO();
  const earliestDate = recordedDates[0];
  let d = earliestDate;

  while (d <= todayStr) {
    const record = getRecordForDate(records, d);
    const dayTasks = getAllTasksForDate(d, record.customTasks || [], timetable);
    const completedSet = new Set(record.completedIds || []);

    tasks.forEach((task) => {
      const stats = result[task.id];
      const matchedIds = findMatchingTaskIdsInDay(dayTasks, task);

      if (matchedIds.length === 0) {
        // Unscheduled day for this task: streak stays intact
        return;
      }

      const isDone = matchedIds.some((id) => completedSet.has(id));
      if (isDone) {
        stats.currentStreak += 1;
        stats.completedCount += 1;
        if (stats.currentStreak > stats.bestStreak) {
          stats.bestStreak = stats.currentStreak;
        }
      } else if (record.isRestDay) {
        // Rest Day: preserve task streak without breaking
        return;
      } else if (d < todayStr) {
        // Missed scheduled day in the past breaks this task's streak
        stats.currentStreak = 0;
      }
    });

    d = addDays(d, 1);
  }

  return result;
}

/**
 * Calculate individual streak stats for a single task
 */
export function calculateTaskStreak(records, task, timetable = null, todayOverride = null) {
  if (!task) return { currentStreak: 0, bestStreak: 0, completedCount: 0 };
  const map = calculateTaskStreaksMap(records, [task], timetable, todayOverride);
  return map[task.id] || { currentStreak: 0, bestStreak: 0, completedCount: 0 };
}

/**
 * Collect unique scheduled tasks across Monday-Sunday for displaying individual habit streaks
 */
export function getUniqueScheduledTasks(timetable = null) {
  const currentTimetable = timetable || getStoredTimetable();
  const seen = new Set();
  const unique = [];

  ALL_WEEK_DAYS.forEach((dayKey) => {
    (currentTimetable[dayKey] || []).forEach((task) => {
      const key = task.groupId
        ? `grp:${task.groupId}`
        : `title:${(task.title || '').trim().toLowerCase()}|${(task.startTime || '').trim().toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(task);
      }
    });
  });

  return unique;
}

/**
 * Calculate real category consistency metrics based on recorded activity
 */
export function calculateConsistencyMetrics(records, daysLookback = 14, timetable = null, categoriesMap = CATEGORIES) {
  const todayStr = getTodayISO();
  let totalCompletedAllTime = 0;
  let totalFocusMinutesAllTime = 0;

  // Count total completed tasks & focus minutes across all recorded history
  Object.values(records).forEach((r) => {
    if (r && Array.isArray(r.completedIds)) {
      totalCompletedAllTime += r.completedIds.length;
    }
    if (r && typeof r.focusMinutes === 'number') {
      totalFocusMinutesAllTime += r.focusMinutes;
    }
  });

  // Category specific tracking over the lookback window
  let codingScheduledDays = 0;
  let codingCompletedDays = 0;

  let gymScheduledDays = 0;
  let gymCompletedDays = 0;

  let sleepScheduledDays = 0;
  let sleepCompletedDays = 0;

  const activeCategoriesMap = categoriesMap || CATEGORIES;
  const categoryCounters = {};
  Object.keys(activeCategoriesMap).forEach((catId) => {
    categoryCounters[catId] = { scheduledDays: 0, completedDays: 0 };
  });

  for (let i = 0; i < daysLookback; i++) {
    const dStr = addDays(todayStr, -i);
    const record = getRecordForDate(records, dStr);
    const tasks = getAllTasksForDate(dStr, record.customTasks || [], timetable);
    const completedSet = new Set(record.completedIds || []);

    // Dynamic per-category tracking for all categories with scheduled tasks
    Object.keys(activeCategoriesMap).forEach((catId) => {
      const catTasks = tasks.filter((t) => (t.category || 'personal') === catId);
      if (catTasks.length > 0) {
        categoryCounters[catId].scheduledDays++;
        if (catTasks.some((t) => completedSet.has(t.id))) {
          categoryCounters[catId].completedDays++;
        }
      }
    });

    // Coding tasks for this date
    const codingTasks = tasks.filter((t) => t.category === 'coding');
    if (codingTasks.length > 0) {
      codingScheduledDays++;
      if (codingTasks.some((t) => completedSet.has(t.id))) {
        codingCompletedDays++;
      }
    }

    // Gym tasks for this date
    const gymTasks = tasks.filter((t) => t.category === 'fitness' || t.title.toLowerCase().includes('gym'));
    if (gymTasks.length > 0) {
      gymScheduledDays++;
      if (gymTasks.some((t) => completedSet.has(t.id))) {
        gymCompletedDays++;
      }
    }

    // Sleep / Wake up tasks
    const sleepTasks = tasks.filter((t) => t.category === 'sleep');
    if (sleepTasks.length > 0) {
      sleepScheduledDays++;
      if (sleepTasks.some((t) => completedSet.has(t.id))) {
        sleepCompletedDays++;
      }
    }
  }

  const codingRate = codingScheduledDays > 0 ? Math.round((codingCompletedDays / codingScheduledDays) * 100) : 0;
  const gymRate = gymScheduledDays > 0 ? Math.round((gymCompletedDays / gymScheduledDays) * 100) : 0;
  const sleepRate = sleepScheduledDays > 0 ? Math.round((sleepCompletedDays / sleepScheduledDays) * 100) : 0;

  const categories = Object.values(activeCategoriesMap)
    .map((cat) => {
      const counts = categoryCounters[cat.id] || { scheduledDays: 0, completedDays: 0 };
      const rate = counts.scheduledDays > 0
        ? Math.round((counts.completedDays / counts.scheduledDays) * 100)
        : 0;
      return {
        id: cat.id,
        label: cat.label,
        icon: cat.icon,
        accent: cat.accent,
        scheduledDays: counts.scheduledDays,
        completedDays: counts.completedDays,
        rate,
      };
    })
    .filter((c) => c.scheduledDays > 0);

  return {
    totalCompletedAllTime,
    totalFocusMinutesAllTime,
    codingRate,
    codingCompletedDays,
    codingScheduledDays,
    gymRate,
    gymCompletedDays,
    gymScheduledDays,
    sleepRate,
    sleepCompletedDays,
    sleepScheduledDays,
    categories,
  };
}

/**
 * Generate a 5-week (35-day) Monday-aligned activity heatmap ending on the week containing today
 */
export function getHeatmapDays(records, weeksCount = 5, timetable = null, todayOverride = null, threshold = 80) {
  const todayStr = todayOverride || getTodayISO();
  const currentWeek = getWeekDaysForDate(todayStr, todayStr);
  const currentMonday = currentWeek[0].dateStr;
  const startMonday = addDays(currentMonday, -(weeksCount - 1) * 7);
  const totalDays = weeksCount * 7;
  const days = [];

  for (let i = 0; i < totalDays; i++) {
    const dateStr = addDays(startMonday, i);
    const isFuture = dateStr > todayStr;
    const prog = isFuture
      ? { total: 0, completed: 0, percentage: 0, qualified: false, isRestDay: false }
      : calculateDayProgress(records, dateStr, timetable, threshold);

    let level = 0;
    if (!isFuture) {
      if (prog.isRestDay) level = -1; // special rest-day styling
      else if (prog.percentage >= threshold) level = 4;
      else if (prog.percentage >= 60) level = 3;
      else if (prog.percentage >= 30) level = 2;
      else if (prog.percentage > 0) level = 1;
    }

    days.push({
      dateStr,
      isToday: dateStr === todayStr,
      isFuture,
      level,
      ...prog,
    });
  }

  return days;
}

/**
 * Calculate high-level analytics insights (Best Day of Week, Focus Time, Active Average)
 */
export function calculateAnalyticsInsights(records, timetable = null, daysLookback = 30, threshold = 80, todayOverride = null) {
  const todayStr = todayOverride || getTodayISO();
  const dayBuckets = {}; // dayIndex -> { sumPct, count }
  let totalFocusMinutes = 0;
  let activeDaysCount = 0;
  let activePctSum = 0;

  for (let i = 0; i < daysLookback; i++) {
    const dStr = addDays(todayStr, -i);
    const rec = getRecordForDate(records, dStr);
    if (typeof rec.focusMinutes === 'number') {
      totalFocusMinutes += rec.focusMinutes;
    }
    const prog = calculateDayProgress(records, dStr, timetable, threshold);
    if (prog.total > 0 && !prog.isRestDay) {
      activeDaysCount++;
      activePctSum += prog.percentage;
      const dayIdx = getDayIndex(dStr);
      if (!dayBuckets[dayIdx]) {
        dayBuckets[dayIdx] = { sumPct: 0, count: 0 };
      }
      dayBuckets[dayIdx].sumPct += prog.percentage;
      dayBuckets[dayIdx].count += 1;
    }
  }

  let bestDayLabel = null;
  let bestDayAvg = 0;
  Object.entries(dayBuckets).forEach(([idx, b]) => {
    const avg = Math.round(b.sumPct / b.count);
    if (avg > bestDayAvg) {
      bestDayAvg = avg;
      bestDayLabel = getDayName(`${todayStr}`).length ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][Number(idx)] : null;
    }
  });

  const overallAvgPct = activeDaysCount > 0 ? Math.round(activePctSum / activeDaysCount) : 0;

  return {
    bestDayLabel,
    bestDayAvg,
    totalFocusMinutes,
    activeDaysCount,
    overallAvgPct,
  };
}

/**
 * Export daily analytics report as CSV string
 */
export function exportAnalyticsCSV(records, timetable = null, daysCount = 30, threshold = 80, todayOverride = null) {
  const todayStr = todayOverride || getTodayISO();
  const rows = ['Date,Day,Completed,Total,Completion %,Qualified,Rest Day,Focus Minutes'];
  for (let i = daysCount - 1; i >= 0; i--) {
    const dStr = addDays(todayStr, -i);
    const rec = getRecordForDate(records, dStr);
    const prog = calculateDayProgress(records, dStr, timetable, threshold);
    const dayName = getDayName(dStr);
    rows.push(
      [
        dStr,
        dayName,
        prog.completed,
        prog.total,
        `${prog.percentage}%`,
        prog.qualified ? 'Yes' : 'No',
        prog.isRestDay ? 'Yes' : 'No',
        rec.focusMinutes || 0,
      ].join(',')
    );
  }
  return rows.join('\n');
}

/**
 * Custom user-created categories persistence
 */
export function getStoredCustomCategories() {
  try {
    const raw = localStorage.getItem(CUSTOM_CATEGORIES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomCategories(categoriesList) {
  try {
    localStorage.setItem(CUSTOM_CATEGORIES_KEY, JSON.stringify(categoriesList));
  } catch (err) {
    console.error('Failed to save custom categories:', err);
  }
}

export function getAllCategoriesMap(customCategories = []) {
  const merged = { ...CATEGORIES };
  (customCategories || []).forEach((cat) => {
    if (cat && cat.id && cat.label) {
      merged[cat.id] = {
        id: cat.id,
        label: cat.label,
        icon: cat.icon || '✨',
        accent: cat.accent || '#62B6B7',
        badgeBg: cat.badgeBg || '#E6F6F6',
        badgeText: '#243B53',
        isUserCategory: true,
      };
    }
  });
  return merged;
}

/**
 * Flexible Weekly Goals persistence (e.g. "Read 3x per week")
 */
export function getStoredWeeklyGoals() {
  try {
    const raw = localStorage.getItem(WEEKLY_GOALS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWeeklyGoals(goals) {
  try {
    localStorage.setItem(WEEKLY_GOALS_KEY, JSON.stringify(goals));
  } catch (err) {
    console.error('Failed to save weekly goals:', err);
  }
}

/**
 * Calculate weekly goal progress across the Monday-Sunday week containing selectedDate
 */
export function calculateWeeklyGoalProgress(records, goals = [], selectedDate = null) {
  const refDate = selectedDate || getTodayISO();
  const weekDays = getWeekDaysForDate(refDate, refDate);
  const weekDates = weekDays.map((d) => d.dateStr);

  return goals.map((goal) => {
    let completedCount = 0;
    const completedDates = [];

    weekDates.forEach((dateStr) => {
      const rec = getRecordForDate(records, dateStr);
      if (Array.isArray(rec.completedGoalIds) && rec.completedGoalIds.includes(goal.id)) {
        completedCount++;
        completedDates.push(dateStr);
      }
    });

    const target = Math.max(1, Number(goal.targetPerWeek) || 1);
    const percentage = Math.min(100, Math.round((completedCount / target) * 100));

    return {
      ...goal,
      targetPerWeek: target,
      completedCount,
      completedDates,
      percentage,
      achieved: completedCount >= target,
      doneOnSelectedDate: completedDates.includes(refDate),
    };
  });
}

/**
 * Reminder preferences persistence
 */
export function getReminderPrefs() {
  try {
    const raw = localStorage.getItem(REMINDER_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        leadMinutes: typeof parsed.leadMinutes === 'number' ? parsed.leadMinutes : 10,
        eveningStreakAlert: parsed.eveningStreakAlert !== false,
      };
    }
  } catch {
    // ignore
  }
  return { leadMinutes: 10, eveningStreakAlert: true };
}

export function saveReminderPrefs(prefs) {
  try {
    localStorage.setItem(REMINDER_PREFS_KEY, JSON.stringify(prefs));
  } catch (err) {
    console.error('Failed to save reminder preferences:', err);
  }
}

/**
 * Streak qualification threshold persistence (default 80%)
 */
export function getStoredStreakThreshold() {
  try {
    const raw = localStorage.getItem(STREAK_THRESHOLD_KEY);
    const num = raw ? Number(raw) : 80;
    return [70, 80, 90, 100].includes(num) ? num : 80;
  } catch {
    return 80;
  }
}

export function saveStreakThreshold(threshold) {
  try {
    localStorage.setItem(STREAK_THRESHOLD_KEY, String(threshold));
  } catch (err) {
    console.error('Failed to save streak threshold:', err);
  }
}

/**
 * Confetti & timer sound effects preferences persistence
 */
export function getStoredEffectsPrefs() {
  try {
    const raw = localStorage.getItem(EFFECTS_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        confettiEnabled: parsed.confettiEnabled !== false,
        soundEnabled: parsed.soundEnabled !== false,
      };
    }
  } catch {
    // ignore
  }
  return { confettiEnabled: true, soundEnabled: true };
}

export function saveEffectsPrefs(prefs) {
  try {
    localStorage.setItem(EFFECTS_PREFS_KEY, JSON.stringify(prefs));
  } catch (err) {
    console.error('Failed to save effects preferences:', err);
  }
}

/**
 * Student Deadlines & Exams persistence
 */
export function getStoredDeadlines() {
  try {
    const raw = localStorage.getItem(DEADLINES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDeadlines(deadlines) {
  try {
    localStorage.setItem(DEADLINES_KEY, JSON.stringify(deadlines));
  } catch (err) {
    console.error('Failed to save deadlines:', err);
  }
}

/**
 * Theme persistence
 */
export function getSavedTheme() {
  return localStorage.getItem(THEME_KEY) || 'light';
}

export function saveTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
}

/**
 * Notification preference persistence
 */
export function getSavedNotificationPref() {
  return localStorage.getItem(NOTIFICATIONS_KEY) === 'true';
}

export function saveNotificationPref(enabled) {
  localStorage.setItem(NOTIFICATIONS_KEY, String(enabled));
}

/**
 * Clear all records
 */
export function clearAllRecords() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(TIMETABLE_STORAGE_KEY);
  localStorage.removeItem(CUSTOM_CATEGORIES_KEY);
  localStorage.removeItem(WEEKLY_GOALS_KEY);
  localStorage.removeItem(DEADLINES_KEY);
}

/**
 * Export data to JSON string (includes records, timetable, categories, goals, deadlines, and streak target)
 */
export function exportDataAsJSON() {
  const records = getStoredRecords();
  const timetable = getStoredTimetable();
  const customCategories = getStoredCustomCategories();
  const weeklyGoals = getStoredWeeklyGoals();
  const deadlines = getStoredDeadlines();
  const streakThreshold = getStoredStreakThreshold();
  return JSON.stringify({
    version: 3,
    exportedAt: new Date().toISOString(),
    records,
    customTimetable: timetable,
    customCategories,
    weeklyGoals,
    deadlines,
    streakThreshold,
  }, null, 2);
}

/**
 * Import data from JSON string
 */
export function importDataFromJSON(jsonString) {
  const parsed = JSON.parse(jsonString);
  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('Invalid backup format');
  }

  let importedRecords = {};
  let importedTimetable = null;
  let importedCategories = null;
  let importedGoals = null;
  let importedDeadlines = null;
  let importedThreshold = null;

  if (parsed.records && typeof parsed.records === 'object') {
    importedRecords = parsed.records;
    if (parsed.customTimetable && typeof parsed.customTimetable === 'object') {
      importedTimetable = parsed.customTimetable;
    }
    if (Array.isArray(parsed.customCategories)) {
      importedCategories = parsed.customCategories;
    }
    if (Array.isArray(parsed.weeklyGoals)) {
      importedGoals = parsed.weeklyGoals;
    }
    if (Array.isArray(parsed.deadlines)) {
      importedDeadlines = parsed.deadlines;
    }
    if (typeof parsed.streakThreshold === 'number') {
      importedThreshold = parsed.streakThreshold;
    }
  } else {
    importedRecords = parsed;
  }

  const validTasks = tasks => Array.isArray(tasks) && tasks.every(t =>
    t && typeof t.id === 'string' && typeof t.title === 'string' &&
    (!t.subtasks || Array.isArray(t.subtasks)));
  if (Array.isArray(importedRecords) || Object.entries(importedRecords).some(([date,r]) =>
    !/^\d{4}-\d{2}-\d{2}$/.test(date) || !r || !Array.isArray(r.completedIds) ||
    (r.customTasks && !validTasks(r.customTasks)))) throw new Error('Invalid day records');
  if (importedTimetable && DAY_KEYS.some(day => {
    const history=importedTimetable.previousDays?.[day] || [];
    return !validTasks(importedTimetable[day] || []) || !Array.isArray(history) ||
      history.some(entry=>!entry || typeof entry.until!=='string' || !validTasks(entry.tasks));
  })) throw new Error('Invalid timetable');
  saveRecords(importedRecords);
  if (importedTimetable) {
    saveStoredTimetable(importedTimetable);
  }
  if (importedCategories) {
    saveCustomCategories(importedCategories);
  }
  if (importedGoals) {
    saveWeeklyGoals(importedGoals);
  }
  if (importedDeadlines) {
    saveDeadlines(importedDeadlines);
  }
  if (importedThreshold) {
    saveStreakThreshold(importedThreshold);
  }

  return {
    records: importedRecords,
    customTimetable: importedTimetable || getStoredTimetable(),
    customCategories: importedCategories || getStoredCustomCategories(),
    weeklyGoals: importedGoals || getStoredWeeklyGoals(),
    deadlines: importedDeadlines || getStoredDeadlines(),
    streakThreshold: importedThreshold || getStoredStreakThreshold(),
  };
}

/**
 * Encode full app data into a compact cross-device sync code (UTF-8 safe Base64)
 */
export function encodeSyncPayload() {
  const json = exportDataAsJSON();
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Decode a cross-device sync code back into a JSON backup string
 */
export function decodeSyncPayload(syncCode) {
  if (!syncCode || typeof syncCode !== 'string') {
    throw new Error('Invalid sync code');
  }
  const trimmed = syncCode.trim();
  const binary = atob(trimmed);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const json = new TextDecoder().decode(bytes);
  JSON.parse(json); // validate JSON
  return json;
}
