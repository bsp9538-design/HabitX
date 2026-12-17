/**
 * Time parsing, sorting, and "Now / Up Next" utilities for Habitix
 */

/**
 * Parse a human time string like "7:00 AM", "8:10 PM", "16:30", or "9 AM"
 * into minutes since midnight (0..1439). Returns null if unparseable.
 */
export function parseTimeToMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const cleaned = timeStr.trim();
  if (!cleaned || /^anytime$/i.test(cleaned)) return null;

  // If a range like "7:00–8:30 AM" or "9:00 AM–4:00 PM" is passed, extract the start part
  const rangeParts = cleaned.split(/[–—-]/);
  let target = rangeParts[0].trim();

  // Inherit AM/PM from end part if start part omitted it (e.g. "7:00–8:30 AM")
  if (rangeParts.length > 1 && !/[ap]m$/i.test(target)) {
    const endMatch = rangeParts[1].trim().match(/\b(am|pm)\b/i);
    if (endMatch) {
      target = `${target} ${endMatch[1]}`;
    }
  }

  const match12 = target.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i);
  if (match12) {
    let hours = Number(match12[1]);
    const mins = Number(match12[2] || '0');
    const period = match12[3].toUpperCase();
    if (hours < 1 || hours > 12 || mins < 0 || mins > 59) return null;
    if (period === 'AM') {
      hours = hours === 12 ? 0 : hours;
    } else {
      hours = hours === 12 ? 12 : hours + 12;
    }
    return hours * 60 + mins;
  }

  const match24 = target.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const hours = Number(match24[1]);
    const mins = Number(match24[2]);
    if (hours < 0 || hours > 23 || mins < 0 || mins > 59) return null;
    return hours * 60 + mins;
  }

  return null;
}

/**
 * Compute duration in minutes between startTime and endTime (if both are valid).
 * Returns null if duration cannot be computed or is <= 0.
 */
export function getTaskDurationMinutes(task) {
  if (!task) return null;
  let startStr = task.startTime || '';
  let endStr = task.endTime || '';

  if ((!startStr || !endStr) && task.time && /[–—-]/.test(task.time)) {
    const parts = task.time.split(/[–—-]/);
    if (!startStr) startStr = parts[0].trim();
    if (!endStr && parts[1]) endStr = parts[1].trim();
  }

  // Handle "7:00–8:30 AM" where startTime lacked AM/PM
  if (startStr && endStr && !/[ap]m$/i.test(startStr)) {
    const endPeriod = endStr.match(/\b(am|pm)\b/i);
    if (endPeriod) {
      startStr = `${startStr} ${endPeriod[1]}`;
    }
  }

  const startMin = parseTimeToMinutes(startStr);
  const endMin = parseTimeToMinutes(endStr);
  if (startMin === null || endMin === null) return null;
  const diff = endMin - startMin;
  return diff > 0 ? diff : null;
}

/**
 * Stably sort an array of tasks chronologically by start time.
 * Tasks without a valid time remain at the end in their original order.
 */
export function sortTasksByTime(tasks = []) {
  return [...tasks]
    .map((task, idx) => ({
      task,
      idx,
      startMin: parseTimeToMinutes(task.startTime || task.time),
    }))
    .sort((a, b) => {
      if (a.startMin === null && b.startMin === null) return a.idx - b.idx;
      if (a.startMin === null) return 1;
      if (b.startMin === null) return -1;
      if (a.startMin !== b.startMin) return a.startMin - b.startMin;
      return a.idx - b.idx;
    })
    .map((entry) => entry.task);
}

/**
 * Determine whether a task is currently active, upcoming, past, or anytime
 */
export function getTaskTimeStatus(task, nowMinutes) {
  if (!task || typeof nowMinutes !== 'number') return 'anytime';

  let startStr = task.startTime || '';
  if (!startStr && task.time && /[–—-]/.test(task.time)) {
    const parts = task.time.split(/[–—-]/);
    startStr = parts[0].trim();
    if (!/[ap]m$/i.test(startStr) && parts[1]) {
      const endPeriod = parts[1].match(/\b(am|pm)\b/i);
      if (endPeriod) startStr = `${startStr} ${endPeriod[1]}`;
    }
  } else if (!startStr && task.time) {
    startStr = task.time;
  }

  const startMin = parseTimeToMinutes(startStr);
  if (startMin === null) return 'anytime';

  const endMin = task.endTime ? parseTimeToMinutes(task.endTime) : null;
  const effectiveEnd = endMin !== null && endMin > startMin ? endMin : startMin + 30;

  if (nowMinutes >= startMin && nowMinutes < effectiveEnd) {
    return 'current';
  }
  if (nowMinutes < startMin) {
    return 'upcoming';
  }
  return 'past';
}

/**
 * Identify the active "Now" task and next uncompleted "Up Next" task for today
 */
export function getNowAndNextTasks(tasks = [], completedSet = new Set(), now = new Date()) {
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const sorted = sortTasksByTime(tasks);

  let nowTask = null;
  let nextTask = null;

  for (const task of sorted) {
    if (completedSet.has(task.id)) continue;
    const status = getTaskTimeStatus(task, nowMinutes);
    if (status === 'current' && !nowTask) {
      nowTask = task;
    } else if (status === 'upcoming' && !nextTask) {
      nextTask = task;
    }
  }

  return { nowTask, nextTask, nowMinutes };
}

/**
 * Extract [startMin, endMin] bounds for a task.
 * Only tasks with an explicit time range (or startTime + endTime) produce an interval;
 * point-in-time tasks (no endTime) get a minimal 1-minute span so adjacent milestones like 7:00 AM wake up and 7:00–8:30 AM breakfast do not falsely conflict!
 */
export function getTaskInterval(task) {
  if (!task) return null;
  let startStr = task.startTime || '';
  let endStr = task.endTime || '';

  if ((!startStr || !endStr) && task.time && /[–—-]/.test(task.time)) {
    const parts = task.time.split(/[–—-]/);
    if (!startStr) startStr = parts[0].trim();
    if (!endStr && parts[1]) endStr = parts[1].trim();
  } else if (!startStr && task.time) {
    startStr = task.time;
  }

  if (startStr && endStr && !/[ap]m$/i.test(startStr)) {
    const endPeriod = endStr.match(/\b(am|pm)\b/i);
    if (endPeriod) startStr = `${startStr} ${endPeriod[1]}`;
  }

  const startMin = parseTimeToMinutes(startStr);
  if (startMin === null) return null;

  const endMin = endStr ? parseTimeToMinutes(endStr) : null;
  if (endMin === null || endMin <= startMin) {
    return { startMin, endMin: startMin, isRange: false };
  }
  return { startMin, endMin, isRange: true };
}

/**
 * Detect overlapping time-range tasks within a single day's task list.
 * Returns { conflictingIds: Set<string>, pairs: Array<{ a, b }> }.
 */
export function detectTimeConflicts(tasks = []) {
  const intervals = tasks
    .map((task) => ({ task, bounds: getTaskInterval(task) }))
    .filter((item) => item.bounds && item.bounds.isRange);

  const conflictingIds = new Set();
  const pairs = [];

  for (let i = 0; i < intervals.length; i++) {
    for (let j = i + 1; j < intervals.length; j++) {
      const a = intervals[i];
      const b = intervals[j];
      // Strict interval overlap: [startA, endA) overlaps [startB, endB)
      if (a.bounds.startMin < b.bounds.endMin && b.bounds.startMin < a.bounds.endMin) {
        conflictingIds.add(a.task.id);
        conflictingIds.add(b.task.id);
        pairs.push({ a: a.task, b: b.task });
      }
    }
  }

  return { conflictingIds, pairs };
}

export function nativeTime(value) {
  const n = parseTimeToMinutes(value);
  return n == null ? '' : [Math.floor(n/60),n%60].map(v=>String(v).padStart(2,'0')).join(':');
}
export function displayTime(value) {
  if (!value) return '';
  const [hours, minutes] = value.split(':');
  return (Number(hours)%12 || 12)+':'+minutes+(Number(hours)<12?' AM':' PM');
}
