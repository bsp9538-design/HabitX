import React from 'react';
import {
  DAY_CONFIGS,
  ALL_WEEK_DAYS,
  WEEKDAY_KEYS,
} from '../data/timetable';

function arraysMatchDays(a, b) {
  if (a.length !== b.length) return false;
  return b.every((d) => a.includes(d));
}

export default function ScheduleScopeSelector({
  selectedDays,
  onChangeDays,
  allowOneOffDate = false,
  isOneOff = false,
  onChangeOneOff,
  oneOffLabel = 'This Date Only',
}) {
  const isAllWeek = !isOneOff && arraysMatchDays(selectedDays, ALL_WEEK_DAYS);
  const isWeekdays = !isOneOff && arraysMatchDays(selectedDays, WEEKDAY_KEYS);
  const isCustomDays = !isOneOff && !isAllWeek && !isWeekdays;

  const handleSelectPreset = (preset) => {
    if (preset === 'oneoff') {
      onChangeOneOff?.(true);
      return;
    }
    onChangeOneOff?.(false);
    if (preset === 'all') {
      onChangeDays([...ALL_WEEK_DAYS]);
    } else if (preset === 'weekdays') {
      onChangeDays([...WEEKDAY_KEYS]);
    }
  };

  const handleToggleDay = (dayKey) => {
    onChangeOneOff?.(false);
    if (selectedDays.includes(dayKey)) {
      onChangeDays(selectedDays.filter((d) => d !== dayKey));
    } else {
      // Keep days ordered Mon -> Sun
      const next = ALL_WEEK_DAYS.filter(
        (d) => d === dayKey || selectedDays.includes(d)
      );
      onChangeDays(next);
    }
  };

  const getSummaryText = () => {
    if (isOneOff) {
      return `Applies once on ${oneOffLabel.replace(/^Only\s+/i, '')}`;
    }
    if (selectedDays.length === 0) {
      return 'Select at least one day';
    }
    if (isAllWeek) {
      return 'Repeats every day (Mon–Sun)';
    }
    if (isWeekdays) {
      return 'Repeats Mon–Fri (excludes Saturday & Sunday)';
    }
    const labels = DAY_CONFIGS
      .filter((d) => selectedDays.includes(d.key))
      .map((d) => d.label);
    return `Repeats every ${labels.join(', ')}`;
  };

  return (
    <div className="form-group">
      <label className="form-label">Schedule / Repeat Days *</label>

      <div className="schedule-preset-grid" role="group" aria-label="Schedule presets">
        {allowOneOffDate && (
          <button
            type="button"
            className={`schedule-preset-btn ${isOneOff ? 'active' : ''}`}
            onClick={() => handleSelectPreset('oneoff')}
          >
            <span>{oneOffLabel}</span>
            <small>One-time</small>
          </button>
        )}

        <button
          type="button"
          className={`schedule-preset-btn ${isAllWeek ? 'active' : ''}`}
          onClick={() => handleSelectPreset('all')}
        >
          <span>All Week</span>
          <small>Mon – Sun</small>
        </button>

        <button
          type="button"
          className={`schedule-preset-btn ${isWeekdays ? 'active' : ''}`}
          onClick={() => handleSelectPreset('weekdays')}
        >
          <span>Weekdays</span>
          <small>Except Sat & Sun</small>
        </button>

        <button
          type="button"
          className={`schedule-preset-btn ${isCustomDays ? 'active' : ''}`}
          onClick={() => {
            onChangeOneOff?.(false);
            if (isAllWeek || isWeekdays || selectedDays.length === 0) {
              onChangeDays(['monday']);
            }
          }}
        >
          <span>Separate Days</span>
          <small>Pick individual days</small>
        </button>
      </div>

      {!isOneOff && (
        <div className="schedule-day-chips" role="group" aria-label="Select days of the week">
          {DAY_CONFIGS.map((day) => {
            const active = selectedDays.includes(day.key);
            return (
              <button
                key={day.key}
                type="button"
                className={`schedule-day-chip ${active ? 'active' : ''}`}
                onClick={() => handleToggleDay(day.key)}
                aria-pressed={active}
                title={day.label}
              >
                {day.short}
              </button>
            );
          })}
        </div>
      )}

      <div className={`schedule-summary-text ${!isOneOff && selectedDays.length === 0 ? 'error' : ''}`}>
        {getSummaryText()}
      </div>
    </div>
  );
}
