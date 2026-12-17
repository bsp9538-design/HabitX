import React, { useState } from 'react';
import { X, Copy } from 'lucide-react';
import { DAY_CONFIGS, ALL_WEEK_DAYS, WEEKDAY_KEYS } from '../data/timetable';
import { useEscapeKey } from '../hooks/useEscapeKey';

function CopyDayForm({ sourceDayKey, onClose, onConfirm }) {
  useEscapeKey(true, onClose);
  const availableTargets = ALL_WEEK_DAYS.filter((k) => k !== sourceDayKey);
  const [selectedTargets, setSelectedTargets] = useState([]);

  const sourceLabel = DAY_CONFIGS.find((d) => d.key === sourceDayKey)?.label || sourceDayKey;

  const toggleDay = (dayKey) => {
    setSelectedTargets((prev) =>
      prev.includes(dayKey) ? prev.filter((k) => k !== dayKey) : [...prev, dayKey]
    );
  };

  const handleConfirm = (e) => {
    e.preventDefault();
    if (selectedTargets.length === 0) return;
    onConfirm(sourceDayKey, selectedTargets);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Copy size={19} color="var(--teal)" />
            <h3 className="modal-title">Copy {sourceLabel}</h3>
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

        <form onSubmit={handleConfirm}>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: '14px' }}>
            Replace the schedule on selected days with a copy of <strong>{sourceLabel}&apos;s</strong> tasks:
          </p>

          <div className="schedule-preset-grid" style={{ marginBottom: '12px' }}>
            <button
              type="button"
              className="schedule-preset-btn"
              onClick={() => setSelectedTargets(availableTargets)}
            >
              <span>All Other Days</span>
              <small>6 days</small>
            </button>
            <button
              type="button"
              className="schedule-preset-btn"
              onClick={() => setSelectedTargets(WEEKDAY_KEYS.filter((k) => k !== sourceDayKey))}
            >
              <span>Other Weekdays</span>
              <small>Mon–Fri</small>
            </button>
          </div>

          <div className="schedule-day-chips">
            {DAY_CONFIGS.map((day) => {
              const isSource = day.key === sourceDayKey;
              const isActive = selectedTargets.includes(day.key);
              return (
                <button
                  key={day.key}
                  type="button"
                  disabled={isSource}
                  className={`schedule-day-chip ${isActive ? 'active' : ''}`}
                  onClick={() => toggleDay(day.key)}
                  title={isSource ? 'Source day' : day.label}
                >
                  {day.short}
                </button>
              );
            })}
          </div>

          <div className="modal-footer-actions">
            <div className="modal-footer-btn-group">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={selectedTargets.length === 0}>
                Copy to {selectedTargets.length} {selectedTargets.length === 1 ? 'Day' : 'Days'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CopyDayModal({ sourceDayKey, onClose, onConfirm }) {
  if (!sourceDayKey) return null;
  return (
    <CopyDayForm
      key={sourceDayKey}
      sourceDayKey={sourceDayKey}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}
