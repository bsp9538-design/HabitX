import React from 'react';

export default function HabitTypeFields({
  habitType,
  onChangeHabitType,
  targetCount,
  onChangeTargetCount,
  unit,
  onChangeUnit,
}) {
  return (
    <div className="form-group">
      <label className="form-label">Tracking Style</label>

      <div className="habit-type-toggle" role="group" aria-label="Habit tracking type">
        <button
          type="button"
          className={`filter-pill-btn ${habitType !== 'quantity' ? 'active' : ''}`}
          onClick={() => onChangeHabitType('binary')}
        >
          Check-off
        </button>
        <button
          type="button"
          className={`filter-pill-btn ${habitType === 'quantity' ? 'active' : ''}`}
          onClick={() => onChangeHabitType('quantity')}
        >
          Counter (e.g. 6/8)
        </button>
      </div>

      {habitType === 'quantity' && (
        <div className="form-time-grid" style={{ marginTop: '8px' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="habit-target-count">
              Daily Target
            </label>
            <input
              id="habit-target-count"
              type="number"
              min={2}
              max={999}
              className="form-input font-mono"
              value={targetCount}
              onChange={(e) => onChangeTargetCount(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="habit-unit-input">
              Unit (Optional)
            </label>
            <input
              id="habit-unit-input"
              type="text"
              className="form-input"
              placeholder="e.g. cups, m, pages"
              value={unit}
              onChange={(e) => onChangeUnit(e.target.value)}
              maxLength={16}
            />
          </div>
        </div>
      )}
    </div>
  );
}
