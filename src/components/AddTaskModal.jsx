import React, { useState } from 'react';
import { X, PlusCircle, Check } from 'lucide-react';
import { DAY_KEYS } from '../data/timetable';
import { useHabitix } from '../context/useHabitix';
import { formatShortDate, getDayIndex, getDayName } from '../utils/dateUtils';
import ScheduleScopeSelector from './ScheduleScopeSelector';
import EditApplyScopeSelector from './EditApplyScopeSelector';
import TaskExtrasFields from './TaskExtrasFields';
import HabitTypeFields from './HabitTypeFields';
import { useEscapeKey } from '../hooks/useEscapeKey';

function AddTaskForm({ onClose, onSave, onSaveRecurring, initialData, selectedDate }) {
  useEscapeKey(true, onClose);
  const { allCategories } = useHabitix();
  const isEditing = Boolean(initialData);
  const currentDayKey = selectedDate ? (DAY_KEYS[getDayIndex(selectedDate)] || 'monday') : 'monday';

  const [isOneOff, setIsOneOff] = useState(true);
  const [selectedDays, setSelectedDays] = useState([currentDayKey]);
  const [editScope, setEditScope] = useState('single');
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
  const [error, setError] = useState('');

  const oneOffLabel = selectedDate ? `Only ${formatShortDate(selectedDate)}` : 'This Date Only';
  const currentDayLabel = selectedDate ? `${getDayName(selectedDate)} (${formatShortDate(selectedDate)})` : 'This Day';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Task name is required');
      return;
    }

    if (!isEditing && !isOneOff && selectedDays.length === 0) {
      setError('Please select at least one day of the week');
      return;
    }

    const taskData = {
      title: title.trim(),
      startTime: startTime.trim(),
      endTime: endTime.trim(),
      category,
      habitType,
      targetCount: habitType === 'quantity' ? Math.max(2, Number(targetCount) || 2) : 1,
      unit: habitType === 'quantity' ? unit.trim() : '',
      notes: notes.trim(),
      subtasks,
    };

    if (isEditing) {
      onSave(taskData, editScope);
    } else if (isOneOff || !onSaveRecurring) {
      onSave(taskData);
    } else {
      onSaveRecurring(selectedDays, taskData);
    }
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header-row">
          <h3 className="modal-title">
            {isEditing ? 'Edit Task' : 'Add New Task'}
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

          <div className="form-group">
            <label className="form-label" htmlFor="task-name-input">
              Task Name *
            </label>
            <input
              id="task-name-input"
              type="text"
              className="form-input"
              placeholder="e.g. Morning Study or Gym Workout"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              autoFocus
              maxLength={100}
            />
          </div>

          <div className="form-time-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="task-start-time-input">
                Start Time
              </label>
              <input
                id="task-start-time-input"
                type="text"
                className="form-input font-mono"
                placeholder="e.g. 6:00 PM"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                maxLength={30}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="task-end-time-input">
                End Time (Optional)
              </label>
              <input
                id="task-end-time-input"
                type="text"
                className="form-input font-mono"
                placeholder="e.g. 7:00 PM"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                maxLength={30}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="task-category-select">
              Category
            </label>
            <select
              id="task-category-select"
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

          {!isEditing && onSaveRecurring && (
            <ScheduleScopeSelector
              selectedDays={selectedDays}
              onChangeDays={(next) => {
                setSelectedDays(next);
                if (error) setError('');
              }}
              allowOneOffDate={true}
              isOneOff={isOneOff}
              onChangeOneOff={(val) => {
                setIsOneOff(val);
                if (error) setError('');
              }}
              oneOffLabel={oneOffLabel}
            />
          )}

          {isEditing && (
            <EditApplyScopeSelector
              scope={editScope}
              onChangeScope={setEditScope}
              dayLabel={currentDayLabel}
              allDaysHint="Monday–Sunday of this week where task exists"
              weekdaysHint="Monday–Friday of this week (excludes Sat & Sun)"
            />
          )}

          <div className="modal-footer-actions">
            <div className="modal-footer-btn-group">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                {isEditing ? <Check size={16} /> : <PlusCircle size={16} />}
                <span>{isEditing ? 'Save Changes' : isOneOff ? 'Add Task' : 'Add to Schedule'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AddTaskModal({
  isOpen,
  onClose,
  onSave,
  onSaveRecurring,
  initialData,
  selectedDate,
}) {
  if (!isOpen) return null;
  return (
    <AddTaskForm
      key={initialData?.id || selectedDate || 'new'}
      onClose={onClose}
      onSave={onSave}
      onSaveRecurring={onSaveRecurring}
      initialData={initialData}
      selectedDate={selectedDate}
    />
  );
}
