import React, { useState, useMemo } from 'react';
import { X, Check, PlusCircle, Trash2, AlertTriangle } from 'lucide-react';
import { DAY_CONFIGS, ALL_WEEK_DAYS } from '../data/timetable';
import { useHabitix } from '../context/useHabitix';
import { getLinkedDayKeys, getMatchingTaskDayKeys } from '../utils/storage';
import { detectTimeConflicts } from '../utils/timeUtils';
import ScheduleScopeSelector from './ScheduleScopeSelector';
import EditApplyScopeSelector from './EditApplyScopeSelector';
import TaskExtrasFields from './TaskExtrasFields';
import HabitTypeFields from './HabitTypeFields';
import { useEscapeKey } from '../hooks/useEscapeKey';

function formatMatchedHint(dayKeys, fallback) {
  if (!dayKeys || dayKeys.length === 0) return fallback;
  const shorts = DAY_CONFIGS
    .filter((d) => dayKeys.includes(d.key))
    .map((d) => d.short);
  return `Updates matching task on ${shorts.join(', ')} (${shorts.length} ${shorts.length === 1 ? 'day' : 'days'})`;
}

function EditTimetableForm({
  onClose,
  onSave,
  onDeleteGroup,
  initialData,
  defaultDayKey,
  defaultDays,
  customTimetable,
}) {
  const { allCategories } = useHabitix();
  useEscapeKey(true, onClose);
  const isEditing = Boolean(initialData);
  const initialDayKey = initialData?.dayKey || defaultDayKey || 'monday';

  const [selectedDays, setSelectedDays] = useState(
    defaultDays || (defaultDayKey ? [defaultDayKey] : [...ALL_WEEK_DAYS])
  );
  const [title, setTitle] = useState(initialData?.title || '');
  const [startTime, setStartTime] = useState(
    initialData?.startTime ?? (initialData?.time && initialData.time !== 'Anytime' ? initialData.time : '')
  );
  const [endTime, setEndTime] = useState(initialData?.endTime || '');
  const [category, setCategory] = useState(initialData?.category || 'coding');
  const [habitType, setHabitType] = useState(initialData?.habitType === 'quantity' ? 'quantity' : 'binary');
  const [targetCount, setTargetCount] = useState(initialData?.targetCount || 8);
  const [unit, setUnit] = useState(initialData?.unit || '');
  const [notes, setNotes] = useState(initialData?.notes || '');
  const [subtasks, setSubtasks] = useState(initialData?.subtasks || []);
  const [editScope, setEditScope] = useState('single');
  const [error, setError] = useState('');

  const linkedDayKeys = isEditing ? getLinkedDayKeys(customTimetable, initialData) : [];
  const hasLinkedDays = linkedDayKeys.length > 1;
  const currentDayLabel = DAY_CONFIGS.find((d) => d.key === initialDayKey)?.label || initialDayKey;

  const all7MatchedKeys = useMemo(
    () => (isEditing ? getMatchingTaskDayKeys(customTimetable, initialDayKey, initialData, 'all_7_days') : []),
    [isEditing, customTimetable, initialDayKey, initialData]
  );
  const weekdaysMatchedKeys = useMemo(
    () => (isEditing ? getMatchingTaskDayKeys(customTimetable, initialDayKey, initialData, 'weekdays_only') : []),
    [isEditing, customTimetable, initialDayKey, initialData]
  );

  // Live overlap check on target day(s)
  const conflictWarning = useMemo(() => {
    if (!customTimetable || !startTime.trim() || !endTime.trim()) return '';
    const checkDays = isEditing
      ? (editScope === 'single'
          ? [initialDayKey]
          : editScope === 'weekdays_only'
          ? weekdaysMatchedKeys
          : all7MatchedKeys)
      : selectedDays;

    const draftTask = {
      id: initialData?.id || '__draft__',
      title: title.trim() || 'This task',
      startTime: startTime.trim(),
      endTime: endTime.trim(),
    };

    for (const dk of checkDays) {
      const existing = (customTimetable[dk] || []).filter((t) => t.id !== initialData?.id);
      const { pairs } = detectTimeConflicts([...existing, draftTask]);
      const overlap = pairs.find((p) => p.a.id === draftTask.id || p.b.id === draftTask.id);
      if (overlap) {
        const other = overlap.a.id === draftTask.id ? overlap.b : overlap.a;
        const dayLabel = DAY_CONFIGS.find((d) => d.key === dk)?.short || dk;
        return `Overlaps with "${other.title}" (${other.time}) on ${dayLabel}`;
      }
    }
    return '';
  }, [customTimetable, startTime, endTime, title, isEditing, editScope, initialDayKey, all7MatchedKeys, weekdaysMatchedKeys, selectedDays, initialData]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Task name is required');
      return;
    }

    if (!isEditing && selectedDays.length === 0) {
      setError('Please select at least one day of the week');
      return;
    }

    onSave({
      dayKey: initialDayKey,
      dayKeys: selectedDays,
      taskId: initialData?.id,
      scope: isEditing ? editScope : 'single',
      taskData: {
        title: title.trim(),
        startTime: startTime.trim(),
        endTime: endTime.trim(),
        category,
        habitType,
        targetCount: habitType === 'quantity' ? Math.max(2, Number(targetCount) || 2) : 1,
        unit: habitType === 'quantity' ? unit.trim() : '',
        notes: notes.trim(),
        subtasks,
      },
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header-row">
          <h3 className="modal-title">
            {isEditing ? 'Edit Timetable Task' : 'Add Timetable Task'}
          </h3>
          <button
            type="button"
            className="btn-icon btn-secondary"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {error && (
            <div className="form-error-banner" role="alert">
              {error}
            </div>
          )}

          {conflictWarning && (
            <div className="form-warning-banner" role="status">
              <AlertTriangle size={15} />
              <span>{conflictWarning}</span>
            </div>
          )}

          {/* Task Name */}
          <div className="form-group">
            <label className="form-label" htmlFor="timetable-task-name">
              Task Name *
            </label>
            <input
              id="timetable-task-name"
              type="text"
              className="form-input"
              placeholder="e.g. Coding Practice or Gym Workout"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              autoFocus
              maxLength={100}
            />
          </div>

          {/* Start Time & End Time in 2 columns */}
          <div className="form-time-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="timetable-start-time">
                Start Time
              </label>
              <input
                id="timetable-start-time"
                type="text"
                className="form-input font-mono"
                placeholder="e.g. 8:10 PM"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                maxLength={30}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="timetable-end-time">
                End Time (Optional)
              </label>
              <input
                id="timetable-end-time"
                type="text"
                className="form-input font-mono"
                placeholder="e.g. 10:00 PM"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                maxLength={30}
              />
            </div>
          </div>

          {/* Category Dropdown */}
          <div className="form-group">
            <label className="form-label" htmlFor="timetable-category-select">
              Category
            </label>
            <select
              id="timetable-category-select"
              className="form-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {Object.values(allCategories).map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.icon} {cat.label}
                </option>
              ))}
            </select>
          </div>

          <HabitTypeFields
            habitType={habitType}
            onChangeHabitType={setHabitType}
            targetCount={targetCount}
            onChangeTargetCount={setTargetCount}
            unit={unit}
            onChangeUnit={setUnit}
          />

          <TaskExtrasFields
            notes={notes}
            onChangeNotes={setNotes}
            subtasks={subtasks}
            onChangeSubtasks={setSubtasks}
          />

          {/* Day selection (Add mode: presets; Edit mode: Only This Day / All 7 Days / Weekdays Only) */}
          {!isEditing ? (
            <ScheduleScopeSelector
              selectedDays={selectedDays}
              onChangeDays={(next) => {
                setSelectedDays(next);
                if (error) setError('');
              }}
              allowOneOffDate={false}
            />
          ) : (
            <EditApplyScopeSelector
              scope={editScope}
              onChangeScope={setEditScope}
              dayLabel={currentDayLabel}
              allDaysHint={formatMatchedHint(
                all7MatchedKeys,
                'Apply to Monday–Sunday where this task exists'
              )}
              weekdaysHint={formatMatchedHint(
                weekdaysMatchedKeys,
                'Apply to Monday–Friday (excludes Sat & Sun)'
              )}
            />
          )}

          <div
            className="modal-footer-actions"
            style={{ justifyContent: hasLinkedDays && onDeleteGroup ? 'space-between' : 'flex-end' }}
          >
            {hasLinkedDays && onDeleteGroup && (
              <button
                type="button"
                className="btn-destructive"
                onClick={() => {
                  onDeleteGroup(initialDayKey, initialData.id);
                  onClose();
                }}
                style={{ fontSize: '0.82rem', padding: '8px 12px' }}
                title="Remove this task from all linked days"
              >
                <Trash2 size={15} />
                <span>Delete All Linked</span>
              </button>
            )}

            <div className="modal-footer-btn-group">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                {isEditing ? <Check size={16} /> : <PlusCircle size={16} />}
                <span>{isEditing ? 'Save Changes' : 'Add to Schedule'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function EditTimetableModal({
  isOpen,
  onClose,
  onSave,
  onDeleteGroup,
  initialData,
  defaultDayKey = 'monday',
  defaultDays = null,
  customTimetable = null,
}) {
  if (!isOpen) return null;
  return (
    <EditTimetableForm
      key={initialData?.id || defaultDayKey || 'new_timetable_task'}
      onClose={onClose}
      onSave={onSave}
      onDeleteGroup={onDeleteGroup}
      initialData={initialData}
      defaultDayKey={defaultDayKey}
      defaultDays={defaultDays}
      customTimetable={customTimetable}
    />
  );
}
