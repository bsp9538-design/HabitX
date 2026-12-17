import React, { useState } from 'react';
import { X, Target } from 'lucide-react';
import { useHabitix } from '../context/useHabitix';
import { useEscapeKey } from '../hooks/useEscapeKey';

function WeeklyGoalForm({ onClose, onSave }) {
  useEscapeKey(true, onClose);
  const { allCategories } = useHabitix();
  const [title, setTitle] = useState('');
  const [targetPerWeek, setTargetPerWeek] = useState(3);
  const [category, setCategory] = useState('personal');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Goal name is required');
      return;
    }
    onSave({ title: title.trim(), targetPerWeek, category });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Target size={20} color="var(--teal)" />
            <h3 className="modal-title">Add Weekly Goal</h3>
          </div>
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
            <label className="form-label" htmlFor="weekly-goal-title">
              Goal Name *
            </label>
            <input
              id="weekly-goal-title"
              type="text"
              className="form-input"
              placeholder="e.g. Read 30 mins or Workout"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              autoFocus
              maxLength={80}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Target Frequency Per Week</label>
            <div className="schedule-day-chips" role="group" aria-label="Target times per week">
              {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                <button
                  key={num}
                  type="button"
                  className={`schedule-day-chip font-mono ${targetPerWeek === num ? 'active' : ''}`}
                  onClick={() => setTargetPerWeek(num)}
                >
                  {num}x
                </button>
              ))}
            </div>
            <div className="schedule-summary-text">
              Complete {targetPerWeek} {targetPerWeek === 1 ? 'time' : 'times'} any days from Mon–Sun
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="weekly-goal-category">
              Category
            </label>
            <select
              id="weekly-goal-category"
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

          <div className="modal-footer-actions">
            <div className="modal-footer-btn-group">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Add Weekly Goal
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function WeeklyGoalModal({ isOpen, onClose, onSave }) {
  if (!isOpen) return null;
  return <WeeklyGoalForm onClose={onClose} onSave={onSave} />;
}
