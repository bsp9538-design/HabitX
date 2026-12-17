import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import confetti from 'canvas-confetti';
import { HabitixContext } from './HabitixContextDefinition';
import {
  getStoredRecords,
  saveRecords,
  getStoredTimetable,
  saveStoredTimetable,
  restoreDefaultTimetable,
  loadSampleTimetable,
  getRecordForDate,
  getAllTasksForDate,
  calculateDayProgress,
  calculateStreakStats,
  calculateTaskStreaksMap,
  getSavedTheme,
  saveTheme,
  getSavedNotificationPref,
  saveNotificationPref,
  clearAllRecords,
  importDataFromJSON,
  decodeSyncPayload,
  addTaskToTimetableDays,
  updateTaskInTimetable,
  updateCustomTaskInRecords,
  deleteTaskFromTimetable,
  clearTimetableDays,
  copyTimetableDay,
  getStoredCustomCategories,
  saveCustomCategories,
  getAllCategoriesMap,
  getStoredWeeklyGoals,
  saveWeeklyGoals,
  calculateWeeklyGoalProgress,
  getReminderPrefs,
  saveReminderPrefs,
  getStoredStreakThreshold,
  saveStreakThreshold,
  getStoredEffectsPrefs,
  saveEffectsPrefs,
  getStoredDeadlines,
  saveDeadlines,
} from '../utils/storage';
import { getTodayISO, addDays } from '../utils/dateUtils';
import { sortTasksByTime, parseTimeToMinutes } from '../utils/timeUtils';
import { ALL_WEEK_DAYS, formatTaskTimeDisplay } from '../data/timetable';

export function HabitixProvider({ children }) {
  // Navigation & Date State
  const [activeTab, setActiveTabState] = useState('today');
  const [isTimetableEditorOpen, setIsTimetableEditorOpen] = useState(false);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [editorReturnTab, setEditorReturnTab] = useState('rituals');
  const [selectedDate, setSelectedDate] = useState(getTodayISO);

  const setActiveTab = useCallback((tab) => {
    setIsTimetableEditorOpen(false);
    setActiveTabState(tab);
  }, []);

  const openQuickAdd = useCallback(() => {
    setIsQuickAddOpen(true);
  }, []);

  const closeQuickAdd = useCallback(() => {
    setIsQuickAddOpen(false);
  }, []);

  const openTimetableEditor = useCallback((returnTab = 'rituals') => {
    setEditorReturnTab(returnTab);
    setIsTimetableEditorOpen(true);
  }, []);

  const closeTimetableEditor = useCallback(() => {
    setIsTimetableEditorOpen(false);
    setActiveTabState(editorReturnTab);
  }, [editorReturnTab]);

  // Theme State (default: light)
  const [theme, setTheme] = useState(getSavedTheme);

  // Notification State
  const [notificationsEnabled, setNotificationsEnabled] = useState(getSavedNotificationPref);

  // Main Records State (Completed task IDs by date)
  const [records, setRecords] = useState(getStoredRecords);

  // Customized Timetable State (Monday–Sunday routines)
  const [customTimetable, setCustomTimetable] = useState(getStoredTimetable);

  // User-Created Categories State
  const [customCategories, setCustomCategories] = useState(getStoredCustomCategories);

  // Flexible Weekly Goals State (e.g. 3x/week)
  const [weeklyGoals, setWeeklyGoals] = useState(getStoredWeeklyGoals);

  // Reminder Preferences State
  const [reminderPrefs, setReminderPrefs] = useState(getReminderPrefs);
  const notifiedRemindersRef = useRef(new Set());

  // Streak Threshold & Effects Preferences State
  const [streakThreshold, setStreakThreshold] = useState(getStoredStreakThreshold);
  const [effectsPrefs, setEffectsPrefs] = useState(getStoredEffectsPrefs);

  // Student Deadlines & Exams State
  const [deadlines, setDeadlines] = useState(getStoredDeadlines);

  // PWA Install Prompt State
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstallable, setIsInstallable] = useState(false);

  // Subtle status feedback toast (supports optional Undo callback)
  const [feedback, setFeedback] = useState(null);
  const feedbackTimerRef = useRef(null);

  const showFeedback = useCallback((message, type = 'success', onUndo = null) => {
    setFeedback({ message, type, onUndo });
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = setTimeout(() => {
      setFeedback(null);
    }, onUndo ? 5000 : 3000);
  }, []);

  const clearFeedback = useCallback(() => {
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
    }
    setFeedback(null);
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  // Apply theme to HTML root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
  }, [theme]);

  // Listen for PWA beforeinstallprompt
  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    window.addEventListener('appinstalled', () => {
      setDeferredPrompt(null);
      setIsInstallable(false);
      console.log('Habitix PWA was installed successfully');
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  // Update records in localStorage when state changes
  const updateRecords = useCallback((updater) => {
    setRecords((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveRecords(next);
      return next;
    });
  }, []);

  // Update timetable in localStorage
  const updateCustomTimetable = useCallback((updater) => {
    setCustomTimetable((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveStoredTimetable(next);
      return next;
    });
  }, []);

  // Current day data computations (memoized for smooth performance)
  const allCategories = useMemo(
    () => getAllCategoriesMap(customCategories),
    [customCategories]
  );

  const currentRecord = useMemo(
    () => getRecordForDate(records, selectedDate),
    [records, selectedDate]
  );

  const currentDayTasks = useMemo(
    () => getAllTasksForDate(selectedDate, currentRecord.customTasks || [], customTimetable),
    [selectedDate, currentRecord.customTasks, customTimetable]
  );

  const currentDayCompletedIds = useMemo(
    () => currentRecord.completedIds || [],
    [currentRecord.completedIds]
  );

  const currentDayCompletedSubtasks = useMemo(
    () => currentRecord.completedSubtasks || [],
    [currentRecord.completedSubtasks]
  );

  const currentDayTaskCounts = useMemo(
    () => currentRecord.taskCounts || {},
    [currentRecord.taskCounts]
  );

  const isCurrentDayRestDay = Boolean(currentRecord.isRestDay);
  const currentDayFocusMinutes = currentRecord.focusMinutes || 0;

  const currentDayProgress = useMemo(
    () => calculateDayProgress(records, selectedDate, customTimetable, streakThreshold),
    [records, selectedDate, customTimetable, streakThreshold]
  );

  const streakStats = useMemo(
    () => calculateStreakStats(records, customTimetable, null, streakThreshold),
    [records, customTimetable, streakThreshold]
  );

  const momentumScore = useMemo(() => {
    const streakBonus = Math.min(30, streakStats.currentStreak * 3 + (streakStats.bestStreak > 0 ? 6 : 0));
    if (currentDayProgress.total === 0) {
      return Math.min(100, streakStats.currentStreak * 5);
    }
    return Math.min(100, Math.round(currentDayProgress.percentage * 0.7) + streakBonus);
  }, [currentDayProgress.total, currentDayProgress.percentage, streakStats.currentStreak, streakStats.bestStreak]);

  const currentDayTaskStreaks = useMemo(
    () => calculateTaskStreaksMap(records, currentDayTasks, customTimetable),
    [records, currentDayTasks, customTimetable]
  );

  const weeklyGoalProgress = useMemo(
    () => calculateWeeklyGoalProgress(records, weeklyGoals, selectedDate),
    [records, weeklyGoals, selectedDate]
  );

  // Toggle Theme
  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  // Toggle Task Completion for selected date (with Undo toast)
  const toggleTask = useCallback(
    (taskId) => {
      const prevRecord = records[selectedDate] || { completedIds: [], customTasks: [] };
      const snapshotRecords = records;
      const exists = (prevRecord.completedIds || []).includes(taskId);
      const taskObj = currentDayTasks.find((t) => t.id === taskId);
      const taskLabel = taskObj?.title || 'Ritual';

      updateRecords((prevRecords) => {
        const record = prevRecords[selectedDate] || { completedIds: [], customTasks: [] };
        const currentlyDone = (record.completedIds || []).includes(taskId);
        const newCompletedIds = currentlyDone
          ? record.completedIds.filter((id) => id !== taskId)
          : [...record.completedIds, taskId];

        const nextCounts = { ...(record.taskCounts || {}) };
        if (taskObj?.habitType === 'quantity' && Number(taskObj.targetCount) > 1) {
          nextCounts[taskId] = currentlyDone ? 0 : Number(taskObj.targetCount);
        }

        const updated = {
          ...prevRecords,
          [selectedDate]: {
            ...record,
            completedIds: newCompletedIds,
            ...(Object.keys(nextCounts).length > 0 ? { taskCounts: nextCounts } : {}),
          },
        };

        if (!currentlyDone && selectedDate === getTodayISO() && effectsPrefs.confettiEnabled) {
          const tasks = getAllTasksForDate(selectedDate, record.customTasks || [], customTimetable);
          const pct = Math.round((newCompletedIds.length / (tasks.length || 1)) * 100);
          if (pct >= streakThreshold) {
            try {
              confetti({
                particleCount: 55,
                spread: 64,
                origin: { y: 0.72 },
                colors: ['#00E599', '#FF9F1C', '#3B82F6', '#F8FAFC'],
              });
            } catch {
              // Ignore if canvas confetti is not supported
            }
          }
        }

        return updated;
      });

      showFeedback(
        exists ? `"${taskLabel}" marked pending` : `Completed "${taskLabel}"`,
        'success',
        () => updateRecords(snapshotRecords)
      );
    },
    [records, selectedDate, currentDayTasks, updateRecords, customTimetable, streakThreshold, effectsPrefs.confettiEnabled, showFeedback]
  );

  // Increment or decrement a quantitative habit counter with Undo toast
  const incrementTaskCount = useCallback(
    (taskId, delta = 1) => {
      const taskObj = currentDayTasks.find((t) => t.id === taskId);
      if (!taskObj) return;
      const target = Math.max(2, Number(taskObj.targetCount) || 2);
      const prevRecord = records[selectedDate] || { completedIds: [], customTasks: [] };
      const wasDone = (prevRecord.completedIds || []).includes(taskId);
      const prevCount =
        prevRecord.taskCounts?.[taskId] !== undefined
          ? Number(prevRecord.taskCounts[taskId])
          : wasDone
          ? target
          : 0;
      const nextCount = Math.min(target, Math.max(0, prevCount + delta));
      if (nextCount === prevCount) return;

      const snapshotRecords = records;

      updateRecords((prevRecords) => {
        const record = prevRecords[selectedDate] || { completedIds: [], customTasks: [] };
        const nextCounts = { ...(record.taskCounts || {}), [taskId]: nextCount };
        const prevCompleted = record.completedIds || [];
        const isDoneNow = nextCount >= target;
        const newCompletedIds = isDoneNow
          ? (prevCompleted.includes(taskId) ? prevCompleted : [...prevCompleted, taskId])
          : prevCompleted.filter((id) => id !== taskId);

        if (isDoneNow && !prevCompleted.includes(taskId) && selectedDate === getTodayISO() && effectsPrefs.confettiEnabled) {
          const tasks = getAllTasksForDate(selectedDate, record.customTasks || [], customTimetable);
          const pct = Math.round((newCompletedIds.length / (tasks.length || 1)) * 100);
          if (pct >= streakThreshold) {
            try {
              confetti({
                particleCount: 55,
                spread: 64,
                origin: { y: 0.72 },
                colors: ['#00E599', '#FF9F1C', '#3B82F6', '#F8FAFC'],
              });
            } catch {
              // ignore
            }
          }
        }

        return {
          ...prevRecords,
          [selectedDate]: {
            ...record,
            taskCounts: nextCounts,
            completedIds: newCompletedIds,
          },
        };
      });

      const unitSuffix = taskObj.unit ? ` ${taskObj.unit}` : '';
      showFeedback(
        `${taskObj.title}: ${nextCount}/${target}${unitSuffix}`,
        'success',
        () => updateRecords(snapshotRecords)
      );
    },
    [records, selectedDate, currentDayTasks, updateRecords, customTimetable, streakThreshold, effectsPrefs.confettiEnabled, showFeedback]
  );

  // Reset Current Selected Date only
  const resetCurrentDay = useCallback(() => {
    updateRecords((prevRecords) => {
      const record = prevRecords[selectedDate] || { completedIds: [], customTasks: [] };
      return {
        ...prevRecords,
        [selectedDate]: {
          ...record,
          completedIds: [],
        },
      };
    });
  }, [selectedDate, updateRecords]);

  // Timetable Customization: Update task in a specific day (or across All 7 Days / Weekdays Only)
  const updateTimetableTask = useCallback(
    (dayKey, taskId, updatedFields, scope = 'single') => {
      updateCustomTimetable((prev) =>
        updateTaskInTimetable(prev, dayKey, taskId, updatedFields, scope)
      );
      const label =
        scope === 'all_7_days'
          ? 'Updated across All 7 Days'
          : scope === 'weekdays_only'
          ? 'Updated across Weekdays (Mon–Fri)'
          : 'Task updated';
      showFeedback(label);
    },
    [updateCustomTimetable, showFeedback]
  );

  // Timetable Customization: Add task across one or multiple days
  const addTimetableTaskToDays = useCallback(
    (dayKeys, taskData) => {
      updateCustomTimetable((prev) => addTaskToTimetableDays(prev, dayKeys, taskData));
      showFeedback(
        dayKeys.length === 7
          ? 'Added to All Week (Mon–Sun)'
          : dayKeys.length === 5 && !dayKeys.includes('saturday') && !dayKeys.includes('sunday')
          ? 'Added to Weekdays (Mon–Fri)'
          : `Added to ${dayKeys.length} ${dayKeys.length === 1 ? 'day' : 'days'}`
      );
    },
    [updateCustomTimetable, showFeedback]
  );

  // Timetable Customization: Add task to a specific day
  const addTimetableTask = useCallback(
    (dayKey, taskData) => {
      addTimetableTaskToDays([dayKey], taskData);
    },
    [addTimetableTaskToDays]
  );

  // Timetable Customization: Delete task from a specific day (or across linked days) with Undo
  const deleteTimetableTask = useCallback(
    (dayKey, taskId, scope = 'single') => {
      let snapshot = null;
      updateCustomTimetable((prev) => {
        snapshot = prev;
        return deleteTaskFromTimetable(prev, dayKey, taskId, scope);
      });
      showFeedback(
        scope === 'group' ? 'Removed from all linked days' : 'Task removed',
        'success',
        snapshot ? () => updateCustomTimetable(snapshot) : null
      );
    },
    [updateCustomTimetable, showFeedback]
  );

  // Timetable Customization: Clear all tasks for a specific day with Undo
  const clearTimetableDay = useCallback(
    (dayKey) => {
      let snapshot = null;
      updateCustomTimetable((prev) => {
        snapshot = prev;
        return clearTimetableDays(prev, [dayKey]);
      });
      showFeedback(
        'Day cleared',
        'success',
        snapshot ? () => updateCustomTimetable(snapshot) : null
      );
    },
    [updateCustomTimetable, showFeedback]
  );

  // Timetable Customization: Clear all tasks for all 7 days with Undo
  const clearAllTimetable = useCallback(() => {
    let snapshot = null;
    updateCustomTimetable((prev) => {
      snapshot = prev;
      return clearTimetableDays(prev, ALL_WEEK_DAYS);
    });
    showFeedback(
      'All days cleared',
      'success',
      snapshot ? () => updateCustomTimetable(snapshot) : null
    );
  }, [updateCustomTimetable, showFeedback]);

  // Copy all tasks from one day to other days
  const copyDayToOtherDays = useCallback(
    (sourceDayKey, targetDayKeys) => {
      updateCustomTimetable((prev) => copyTimetableDay(prev, sourceDayKey, targetDayKeys));
      showFeedback(`Copied schedule to ${targetDayKeys.length} ${targetDayKeys.length === 1 ? 'day' : 'days'}`);
    },
    [updateCustomTimetable, showFeedback]
  );

  // Timetable Customization: Reorder tasks within a day
  const reorderTimetableTasks = useCallback(
    (dayKey, fromIndex, toIndex) => {
      updateCustomTimetable((prev) => {
        const dayTasks = [...(prev[dayKey] || [])];
        if (fromIndex < 0 || fromIndex >= dayTasks.length || toIndex < 0 || toIndex >= dayTasks.length) {
          return prev;
        }
        const [moved] = dayTasks.splice(fromIndex, 1);
        dayTasks.splice(toIndex, 0, moved);
        return {
          ...prev,
          [dayKey]: dayTasks,
        };
      });
    },
    [updateCustomTimetable]
  );

  // Sort tasks chronologically by startTime within a day
  const sortTimetableDayByTime = useCallback(
    (dayKey) => {
      updateCustomTimetable((prev) => ({
        ...prev,
        [dayKey]: sortTasksByTime(prev[dayKey] || []),
      }));
      showFeedback('Sorted by time');
    },
    [updateCustomTimetable, showFeedback]
  );

  // Toggle Rest Day for selectedDate
  const toggleRestDay = useCallback(() => {
    updateRecords((prevRecords) => {
      const record = prevRecords[selectedDate] || { completedIds: [], customTasks: [] };
      const nextRest = !record.isRestDay;
      showFeedback(nextRest ? 'Marked as Rest Day (streak protected)' : 'Rest Day removed');
      return {
        ...prevRecords,
        [selectedDate]: {
          ...record,
          isRestDay: nextRest,
        },
      };
    });
  }, [selectedDate, updateRecords, showFeedback]);

  // Toggle subtask completion for selectedDate
  const toggleSubtask = useCallback(
    (taskId, subtaskId) => {
      const key = `${taskId}::${subtaskId}`;
      updateRecords((prevRecords) => {
        const record = prevRecords[selectedDate] || { completedIds: [], customTasks: [] };
        const existing = record.completedSubtasks || [];
        const exists = existing.includes(key);
        const nextSubtasks = exists
          ? existing.filter((k) => k !== key)
          : [...existing, key];
        return {
          ...prevRecords,
          [selectedDate]: {
            ...record,
            completedSubtasks: nextSubtasks,
          },
        };
      });
    },
    [selectedDate, updateRecords]
  );

  // Log completed focus session minutes on selectedDate
  const logFocusMinutes = useCallback(
    (minutes, taskIdToComplete = null) => {
      const added = Math.max(1, Math.round(minutes));
      updateRecords((prevRecords) => {
        const record = prevRecords[selectedDate] || { completedIds: [], customTasks: [] };
        const completedIds = record.completedIds || [];
        const nextCompletedIds =
          taskIdToComplete && !completedIds.includes(taskIdToComplete)
            ? [...completedIds, taskIdToComplete]
            : completedIds;
        return {
          ...prevRecords,
          [selectedDate]: {
            ...record,
            focusMinutes: (record.focusMinutes || 0) + added,
            completedIds: nextCompletedIds,
          },
        };
      });
      showFeedback(`Logged ${added}m focus session!`);
    },
    [selectedDate, updateRecords, showFeedback]
  );

  // Custom Categories CRUD
  const addCustomCategory = useCallback(
    ({ label, icon, accent }) => {
      const trimmed = label.trim();
      if (!trimmed) return;
      const newCat = {
        id: `cat_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        label: trimmed,
        icon: icon?.trim() || '✨',
        accent: accent || '#6366F1',
        badgeBg: '#EEF2FF',
        badgeText: '#0F172A',
        isUserCategory: true,
      };
      setCustomCategories((prev) => {
        const next = [...prev, newCat];
        saveCustomCategories(next);
        return next;
      });
      showFeedback(`Category "${trimmed}" added`);
      return newCat;
    },
    [showFeedback]
  );

  const deleteCustomCategory = useCallback(
    (catId) => {
      setCustomCategories((prev) => {
        const next = prev.filter((c) => c.id !== catId);
        saveCustomCategories(next);
        return next;
      });
      showFeedback('Category removed');
    },
    [showFeedback]
  );

  // Flexible Weekly Goals CRUD & toggle
  const addWeeklyGoal = useCallback(
    ({ title, targetPerWeek, category }) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const newGoal = {
        id: `goal_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        title: trimmed,
        targetPerWeek: Math.min(7, Math.max(1, Number(targetPerWeek) || 3)),
        category: category || 'personal',
      };
      setWeeklyGoals((prev) => {
        const next = [...prev, newGoal];
        saveWeeklyGoals(next);
        return next;
      });
      showFeedback(`Weekly goal "${trimmed}" added`);
    },
    [showFeedback]
  );

  const deleteWeeklyGoal = useCallback(
    (goalId) => {
      setWeeklyGoals((prev) => {
        const next = prev.filter((g) => g.id !== goalId);
        saveWeeklyGoals(next);
        return next;
      });
      showFeedback('Weekly goal removed');
    },
    [showFeedback]
  );

  const toggleWeeklyGoalToday = useCallback(
    (goalId) => {
      updateRecords((prevRecords) => {
        const record = prevRecords[selectedDate] || { completedIds: [], customTasks: [] };
        const existing = record.completedGoalIds || [];
        const exists = existing.includes(goalId);
        const nextGoals = exists
          ? existing.filter((id) => id !== goalId)
          : [...existing, goalId];
        return {
          ...prevRecords,
          [selectedDate]: {
            ...record,
            completedGoalIds: nextGoals,
          },
        };
      });
    },
    [selectedDate, updateRecords]
  );

  // Update Reminder Preferences
  const updateReminderPrefs = useCallback(
    (partial) => {
      setReminderPrefs((prev) => {
        const next = { ...prev, ...partial };
        saveReminderPrefs(next);
        return next;
      });
      showFeedback('Reminder settings updated');
    },
    [showFeedback]
  );

  const sendTestNotification = useCallback(async () => {
    if (!('Notification' in window)) {
      alert('This browser does not support desktop notifications.');
      return;
    }
    let perm = Notification.permission;
    if (perm !== 'granted' && perm !== 'denied') {
      perm = await Notification.requestPermission();
    }
    if (perm === 'granted') {
      new Notification('Habitix Reminder Test', {
        body: 'Notifications are working! You will be alerted before scheduled tasks.',
        icon: './favicon-32x32.png',
      });
      showFeedback('Test notification sent');
    } else {
      alert('Notifications are blocked in your browser settings.');
    }
  }, [showFeedback]);

  // Live background reminder checker (checks every 30s when notifications are enabled)
  useEffect(() => {
    if (!notificationsEnabled) return undefined;
    if (!('Notification' in window) || Notification.permission !== 'granted') return undefined;

    const checkReminders = () => {
      const todayStr = getTodayISO();
      const rec = getRecordForDate(records, todayStr);
      if (rec.isRestDay) return;

      const todayTasks = getAllTasksForDate(todayStr, rec.customTasks || [], customTimetable);
      const completedSet = new Set(rec.completedIds || []);
      const now = new Date();
      const nowMinutes = now.getHours() * 60 + now.getMinutes();
      const lead = reminderPrefs.leadMinutes ?? 10;

      todayTasks.forEach((task) => {
        if (completedSet.has(task.id)) return;
        const startMin = parseTimeToMinutes(task.startTime || task.time);
        if (startMin === null) return;

        const notifyWindowStart = startMin - lead;
        if (nowMinutes >= notifyWindowStart && nowMinutes <= startMin + 1) {
          const dedupeKey = `${todayStr}:${task.id}`;
          if (!notifiedRemindersRef.current.has(dedupeKey)) {
            notifiedRemindersRef.current.add(dedupeKey);
            try {
              new Notification(
                lead > 0 ? `Upcoming in ${Math.max(0, startMin - nowMinutes)}m: ${task.title}` : `Starting now: ${task.title}`,
                {
                  body: `Scheduled for ${formatTaskTimeDisplay(task)}`,
                  icon: './favicon-32x32.png',
                }
              );
            } catch {
              // ignore notification runtime errors
            }
          }
        }
      });

      // Evening streak reminder at or after 8:00 PM if below streakThreshold
      if (reminderPrefs.eveningStreakAlert && nowMinutes >= 20 * 60 && todayTasks.length > 0) {
        const prog = calculateDayProgress(records, todayStr, customTimetable, streakThreshold);
        const streakKey = `${todayStr}:evening_streak`;
        if (!prog.qualified && !notifiedRemindersRef.current.has(streakKey)) {
          notifiedRemindersRef.current.add(streakKey);
          try {
            new Notification('Keep your Habitix streak alive!', {
              body: `You're at ${prog.percentage}% today (${prog.completed}/${prog.total}). Reach ${streakThreshold}% to qualify!`,
              icon: './favicon-32x32.png',
            });
          } catch {
            // ignore
          }
        }
      }
    };

    checkReminders();
    const timer = setInterval(checkReminders, 30000);
    return () => clearInterval(timer);
  }, [notificationsEnabled, records, customTimetable, reminderPrefs, streakThreshold]);

  // Restore Default Timetable (empty by default)
  const restoreDefaults = useCallback(() => {
    const restored = restoreDefaultTimetable();
    setCustomTimetable(restored);
    showFeedback('Reset to empty timetable');
  }, [showFeedback]);

  // Load optional Sample Student Timetable
  const loadSampleRoutine = useCallback(() => {
    const sample = loadSampleTimetable();
    setCustomTimetable(sample);
    showFeedback('Sample routine loaded');
  }, [showFeedback]);

  // Add Custom Task to current date (one-off date task)
  const addCustomTask = useCallback(
    (taskData) => {
      const newTask = {
        id: 'custom_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        title: taskData.title.trim(),
        startTime: taskData.startTime?.trim() || '',
        endTime: taskData.endTime?.trim() || '',
        time: formatTaskTimeDisplay(taskData),
        category: taskData.category || 'personal',
        isCustom: true,
        ...(taskData.notes?.trim() ? { notes: taskData.notes.trim() } : {}),
        ...(Array.isArray(taskData.subtasks) && taskData.subtasks.length > 0
          ? { subtasks: taskData.subtasks }
          : {}),
        ...(taskData.habitType === 'quantity' && Number(taskData.targetCount) > 1
          ? {
              habitType: 'quantity',
              targetCount: Math.max(2, Math.round(Number(taskData.targetCount))),
              unit: taskData.unit?.trim() || '',
            }
          : {}),
      };

      updateRecords((prevRecords) => {
        const record = prevRecords[selectedDate] || { completedIds: [], customTasks: [] };
        return {
          ...prevRecords,
          [selectedDate]: {
            ...record,
            customTasks: [...(record.customTasks || []), newTask],
          },
        };
      });
      showFeedback('Task added');
    },
    [selectedDate, updateRecords, showFeedback]
  );

  // Update Custom Task (supports Only This Day, All 7 Days, Weekdays Only)
  const updateCustomTask = useCallback(
    (taskId, updatedFields, scope = 'single') => {
      updateRecords((prevRecords) =>
        updateCustomTaskInRecords(prevRecords, selectedDate, taskId, updatedFields, scope)
      );
      showFeedback(
        scope === 'all_7_days'
          ? 'Updated across All 7 Days'
          : scope === 'weekdays_only'
          ? 'Updated across Weekdays (Mon–Fri)'
          : 'Task updated'
      );
    },
    [selectedDate, updateRecords, showFeedback]
  );

  // Delete Custom Task (one-off date task) with Undo
  const deleteCustomTask = useCallback(
    (taskId) => {
      let snapshot = null;
      updateRecords((prevRecords) => {
        snapshot = prevRecords;
        const record = prevRecords[selectedDate] || { completedIds: [], customTasks: [] };
        return {
          ...prevRecords,
          [selectedDate]: {
            ...record,
            completedIds: (record.completedIds || []).filter((id) => id !== taskId),
            customTasks: (record.customTasks || []).filter((t) => t.id !== taskId),
          },
        };
      });
      showFeedback(
        'Task deleted',
        'success',
        snapshot ? () => updateRecords(snapshot) : null
      );
    },
    [selectedDate, updateRecords, showFeedback]
  );

  // Update Streak Threshold
  const updateStreakThreshold = useCallback(
    (nextThreshold) => {
      setStreakThreshold(nextThreshold);
      saveStreakThreshold(nextThreshold);
      showFeedback(`Daily streak target set to ${nextThreshold}%`);
    },
    [showFeedback]
  );

  // Update Effects Preferences
  const updateEffectsPrefs = useCallback(
    (partial) => {
      setEffectsPrefs((prev) => {
        const next = { ...prev, ...partial };
        saveEffectsPrefs(next);
        return next;
      });
      showFeedback('Preferences updated');
    },
    [showFeedback]
  );

  // Student Deadlines & Exams CRUD
  const addDeadline = useCallback(
    ({ title, course, dueDate, type }) => {
      if (!title?.trim() || !dueDate) return;
      const newDeadline = {
        id: `dl_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        title: title.trim(),
        course: course?.trim() || '',
        dueDate,
        type: type || 'assignment',
        completed: false,
      };
      setDeadlines((prev) => {
        const next = [...prev, newDeadline].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
        saveDeadlines(next);
        return next;
      });
      showFeedback('Deadline added');
    },
    [showFeedback]
  );

  const toggleDeadline = useCallback((deadlineId) => {
    setDeadlines((prev) => {
      const next = prev.map((d) =>
        d.id === deadlineId ? { ...d, completed: !d.completed } : d
      );
      saveDeadlines(next);
      return next;
    });
  }, []);

  const deleteDeadline = useCallback(
    (deadlineId) => {
      setDeadlines((prev) => {
        const next = prev.filter((d) => d.id !== deadlineId);
        saveDeadlines(next);
        return next;
      });
      showFeedback('Deadline removed');
    },
    [showFeedback]
  );

  // Toggle Notifications
  const toggleNotifications = useCallback(async () => {
    if (!('Notification' in window)) {
      alert('This browser does not support desktop notifications.');
      return;
    }

    if (Notification.permission === 'granted') {
      const nextState = !notificationsEnabled;
      setNotificationsEnabled(nextState);
      saveNotificationPref(nextState);
    } else if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setNotificationsEnabled(true);
        saveNotificationPref(true);
        new Notification('Habitix Notifications Enabled', {
          body: 'Habitix will keep you motivated with your college & coding routine!',
          icon: './favicon-32x32.png',
        });
      } else {
        setNotificationsEnabled(false);
        saveNotificationPref(false);
      }
    } else {
      alert('Notifications are blocked in your browser settings. Please enable them in browser settings.');
    }
  }, [notificationsEnabled]);

  // Install PWA
  const installPwa = useCallback(async () => {
    if (!deferredPrompt) {
      alert('To install Habitix on your phone or tablet:\n\n1. Open your browser menu (tap the 3 dots or Share button on iOS).\n2. Tap "Add to Home Screen".');
      return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      console.log('User accepted PWA installation');
    }
    setDeferredPrompt(null);
    setIsInstallable(false);
  }, [deferredPrompt]);

  // Reset all application data
  const resetAllData = useCallback(() => {
    clearAllRecords();
    setRecords({});
    setCustomTimetable(getStoredTimetable());
    setCustomCategories([]);
    setWeeklyGoals([]);
    setDeadlines([]);
    showFeedback('All data reset');
  }, [showFeedback]);

  // Import JSON backup
  const importBackup = useCallback(
    (jsonStr) => {
      const {
        records: importedRecords,
        customTimetable: importedTimetable,
        customCategories: importedCategories,
        weeklyGoals: importedGoals,
        deadlines: importedDeadlines,
        streakThreshold: importedThreshold,
      } = importDataFromJSON(jsonStr);
      setRecords(importedRecords);
      if (importedTimetable) {
        setCustomTimetable(importedTimetable);
      }
      if (Array.isArray(importedCategories)) {
        setCustomCategories(importedCategories);
      }
      if (Array.isArray(importedGoals)) {
        setWeeklyGoals(importedGoals);
      }
      if (Array.isArray(importedDeadlines)) {
        setDeadlines(importedDeadlines);
      }
      if (typeof importedThreshold === 'number') {
        setStreakThreshold(importedThreshold);
      }
      showFeedback('Backup restored successfully');
    },
    [showFeedback]
  );

  // Pending #sync= code from URL hash (lazy-initialized once without setState-in-effect)
  const [pendingSyncCode, setPendingSyncCode] = useState(() => {
    const hash = window.location.hash || '';
    if (hash.startsWith('#sync=')) {
      try {
        return decodeURIComponent(hash.slice(6));
      } catch {
        return null;
      }
    }
    return null;
  });

  // Import cross-device sync code
  const importSyncCode = useCallback(
    (syncCode) => {
      const jsonStr = decodeSyncPayload(syncCode);
      importBackup(jsonStr);
    },
    [importBackup]
  );

  const acceptPendingSync = useCallback(() => {
    if (!pendingSyncCode) return;
    try {
      importSyncCode(pendingSyncCode);
      setPendingSyncCode(null);
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch {
      showFeedback('Invalid sync link', 'error');
      setPendingSyncCode(null);
    }
  }, [pendingSyncCode, importSyncCode, showFeedback]);

  const dismissPendingSync = useCallback(() => {
    setPendingSyncCode(null);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }, []);

  // Go to Today
  const goToToday = useCallback(() => {
    setSelectedDate(getTodayISO());
  }, []);

  // Jump by relative days
  const changeDateByDays = useCallback((offset) => {
    setSelectedDate((curr) => addDays(curr, offset));
  }, []);

  const value = useMemo(
    () => ({
      activeTab,
      setActiveTab,
      isTimetableEditorOpen,
      editorReturnTab,
      openTimetableEditor,
      closeTimetableEditor,
      isQuickAddOpen,
      openQuickAdd,
      closeQuickAdd,
      selectedDate,
      setSelectedDate,
      theme,
      toggleTheme,
      notificationsEnabled,
      toggleNotifications,
      records,
      customTimetable,
      customCategories,
      allCategories,
      weeklyGoals,
      weeklyGoalProgress,
      deadlines,
      reminderPrefs,
      streakThreshold,
      effectsPrefs,
      currentDayTasks,
      currentDayCompletedIds,
      currentDayCompletedSubtasks,
      currentDayTaskCounts,
      isCurrentDayRestDay,
      currentDayFocusMinutes,
      currentDayProgress,
      streakStats,
      momentumScore,
      currentDayTaskStreaks,
      feedback,
      showFeedback,
      clearFeedback,
      toggleTask,
      incrementTaskCount,
      toggleSubtask,
      toggleRestDay,
      logFocusMinutes,
      resetCurrentDay,
      updateCustomTimetable,
      updateTimetableTask,
      addTimetableTask,
      addTimetableTaskToDays,
      deleteTimetableTask,
      clearTimetableDay,
      clearAllTimetable,
      copyDayToOtherDays,
      reorderTimetableTasks,
      sortTimetableDayByTime,
      restoreDefaults,
      loadSampleRoutine,
      addCustomTask,
      updateCustomTask,
      deleteCustomTask,
      addCustomCategory,
      deleteCustomCategory,
      addWeeklyGoal,
      deleteWeeklyGoal,
      toggleWeeklyGoalToday,
      addDeadline,
      toggleDeadline,
      deleteDeadline,
      updateReminderPrefs,
      updateStreakThreshold,
      updateEffectsPrefs,
      sendTestNotification,
      resetAllData,
      importBackup,
      importSyncCode,
      pendingSyncCode,
      acceptPendingSync,
      dismissPendingSync,
      goToToday,
      changeDateByDays,
      isInstallable,
      installPwa,
    }),
    [
      activeTab,
      setActiveTab,
      isTimetableEditorOpen,
      editorReturnTab,
      openTimetableEditor,
      closeTimetableEditor,
      isQuickAddOpen,
      openQuickAdd,
      closeQuickAdd,
      selectedDate,
      theme,
      toggleTheme,
      notificationsEnabled,
      toggleNotifications,
      records,
      customTimetable,
      customCategories,
      allCategories,
      weeklyGoals,
      weeklyGoalProgress,
      deadlines,
      reminderPrefs,
      streakThreshold,
      effectsPrefs,
      currentDayTasks,
      currentDayCompletedIds,
      currentDayCompletedSubtasks,
      currentDayTaskCounts,
      isCurrentDayRestDay,
      currentDayFocusMinutes,
      currentDayProgress,
      streakStats,
      momentumScore,
      currentDayTaskStreaks,
      feedback,
      showFeedback,
      clearFeedback,
      toggleTask,
      incrementTaskCount,
      toggleSubtask,
      toggleRestDay,
      logFocusMinutes,
      resetCurrentDay,
      updateCustomTimetable,
      updateTimetableTask,
      addTimetableTask,
      addTimetableTaskToDays,
      deleteTimetableTask,
      clearTimetableDay,
      clearAllTimetable,
      copyDayToOtherDays,
      reorderTimetableTasks,
      sortTimetableDayByTime,
      restoreDefaults,
      loadSampleRoutine,
      addCustomTask,
      updateCustomTask,
      deleteCustomTask,
      addCustomCategory,
      deleteCustomCategory,
      addWeeklyGoal,
      deleteWeeklyGoal,
      toggleWeeklyGoalToday,
      addDeadline,
      toggleDeadline,
      deleteDeadline,
      updateReminderPrefs,
      updateStreakThreshold,
      updateEffectsPrefs,
      sendTestNotification,
      resetAllData,
      importBackup,
      importSyncCode,
      pendingSyncCode,
      acceptPendingSync,
      dismissPendingSync,
      goToToday,
      changeDateByDays,
      isInstallable,
      installPwa,
    ]
  );

  return <HabitixContext.Provider value={value}>{children}</HabitixContext.Provider>;
}
