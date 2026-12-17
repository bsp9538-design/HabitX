import React, { useState } from 'react';
import { X, BookOpen } from 'lucide-react';
import { getTodayISO } from '../utils/dateUtils';
import { useEscapeKey } from '../hooks/useEscapeKey';

function DeadlineForm({ onClose, onSave }) {
  useEscapeKey(true, onClose);
  const [title, setTitle] = useState('');
  const [course, setCourse] = useState('');
  const [dueDate, setDueDate] = useState(getTodayISO);
  const [type, setType] = useState('assignment');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Title is required');
      return;
    }
    if (!dueDate) {
      setError('Due date is required');
      return;
    }
    onSave({
      title: title.trim(),
      course: course.trim(),
      dueDate,
      type,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BookOpen size={20} color="var(--teal)" />
            <h3 className="modal-title">Add Deadline / Exam</h3>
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
            <label className="form-label" htmlFor="deadline-title">
              Assignment / Exam Title *
            </label>
            <input
              id="deadline-title"
              type="text"
              className="form-input"
              placeholder="e.g. Data Structures Lab 4 or Midterm"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              autoFocus
              maxLength={90}
            />
          </div>

          <div className="form-time-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="deadline-course">
                Subject / Course
              </label>
              <input
                id="deadline-course"
                type="text"
                className="form-input"
                placeholder="e.g. CS201"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                maxLength={40}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="deadline-type">
                Type
              </label>
              <select
                id="deadline-type"
                className="form-select"
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                <option value="assignment">📝 Assignment</option>
                <option value="exam">🎓 Exam / Quiz</option>
                <option value="project">🚀 Project</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="deadline-date">
              Due Date *
            </label>
            <input
              id="deadline-date"
              type="date"
              className="form-input font-mono"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          <div className="modal-footer-actions">
            <div className="modal-footer-btn-group">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Save Deadline
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function DeadlineModal({ isOpen, onClose, onSave }) {
  if (!isOpen) return null;
  return <DeadlineForm onClose={onClose} onSave={onSave} />;
}
