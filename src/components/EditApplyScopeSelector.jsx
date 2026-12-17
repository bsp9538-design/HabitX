import React from 'react';

export default function EditApplyScopeSelector({
  scope,
  onChangeScope,
  dayLabel = 'This Day',
  allDaysHint = 'Monday–Sunday',
  weekdaysHint = 'Monday–Friday (excludes Sat & Sun)',
}) {
  const options = [
    {
      id: 'single',
      title: 'Only This Day',
      description: `Update ${dayLabel} only`,
    },
    {
      id: 'all_7_days',
      title: 'All 7 Days',
      description: allDaysHint,
    },
    {
      id: 'weekdays_only',
      title: 'Weekdays Only',
      description: weekdaysHint,
    },
  ];

  return (
    <div className="form-group">
      <label className="form-label">Apply Changes To</label>
      <div className="schedule-scope-options" role="radiogroup" aria-label="Apply changes scope">
        {options.map((opt) => {
          const isSelected = scope === opt.id;
          return (
            <label
              key={opt.id}
              className={`scope-radio-option ${isSelected ? 'active' : ''}`}
            >
              <input
                type="radio"
                name="editApplyScope"
                value={opt.id}
                checked={isSelected}
                onChange={() => onChangeScope(opt.id)}
              />
              <div className="scope-radio-text">
                <span className="scope-radio-title">{opt.title}</span>
                <span className="scope-radio-desc">{opt.description}</span>
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
}
