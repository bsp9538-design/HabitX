import React, { useRef, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, RotateCcw } from 'lucide-react';
import { useHabitix } from '../context/useHabitix';
import {
  getDayName,
  formatShortDate,
  getWeekDaysForDate,
  getTodayISO,
} from '../utils/dateUtils';
import { calculateDayProgress } from '../utils/storage';

export default function DaySelector() {
  const {
    selectedDate,
    setSelectedDate,
    goToToday,
    changeDateByDays,
    records,
    customTimetable,
    streakThreshold,
  } = useHabitix();
  const dateInputRef = useRef(null);

  const selectedDayName = getDayName(selectedDate);
  const weekDays = getWeekDaysForDate(selectedDate, selectedDate);
  const isTodaySelected = selectedDate === getTodayISO();

  const weekProgressMap = useMemo(() => {
    const map = {};
    weekDays.forEach((d) => {
      map[d.dateStr] = calculateDayProgress(records, d.dateStr, customTimetable, streakThreshold);
    });
    return map;
  }, [weekDays, records, customTimetable, streakThreshold]);

  const handleNativeDateChange = (e) => {
    if (e.target.value) {
      setSelectedDate(e.target.value);
    }
  };

  const triggerDatePicker = () => {
    if (dateInputRef.current) {
      if (typeof dateInputRef.current.showPicker === 'function') {
        dateInputRef.current.showPicker();
      } else {
        dateInputRef.current.focus();
      }
    }
  };

  const arcRadius = 14;
  const arcCircumference = 2 * Math.PI * arcRadius;

  return (
    <div className="scrubber-section" aria-label="7-Day Completion Scrubber">
      <div className="scrubber-top-bar">
        <div className="scrubber-meta">
          <span className="eyebrow-label">{isTodaySelected ? 'ACTIVE TIMELINE' : selectedDayName.toUpperCase()}</span>
          {!isTodaySelected && (
            <button
              type="button"
              className="btn-secondary btn-today-shortcut"
              onClick={goToToday}
              title="Return to Today (T)"
            >
              <RotateCcw size={12} />
              <span>Today</span>
            </button>
          )}
        </div>

        <div className="calendar-action-group">
          <button
            type="button"
            className="btn-icon btn-secondary btn-date-nav"
            onClick={() => changeDateByDays(-1)}
            aria-label="Previous Day"
            title="Previous Day (←)"
          >
            <ChevronLeft size={15} />
          </button>

          <div className="date-input-hidden-wrapper">
            <button
              type="button"
              className="btn-icon btn-secondary btn-date-nav"
              onClick={triggerDatePicker}
              aria-label="Pick date from calendar"
              title="Pick a date"
            >
              <CalendarIcon size={14} />
            </button>
            <input
              ref={dateInputRef}
              type="date"
              className="date-native-input"
              value={selectedDate}
              onChange={handleNativeDateChange}
              aria-label="Select Date"
            />
          </div>

          <button
            type="button"
            className="btn-icon btn-secondary btn-date-nav"
            onClick={() => changeDateByDays(1)}
            aria-label="Next Day"
            title="Next Day (→)"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      {/* Interactive 7-Day Scrubber Strip with SVG Completion Arcs */}
      <div className="week-days-strip" role="tablist" aria-label="Days of the week">
        {weekDays.map((day) => {
          const prog = weekProgressMap[day.dateStr] || { total: 0, percentage: 0, qualified: false };
          const pct = Math.min(100, Math.max(0, prog.percentage || 0));
          const strokeOffset = arcCircumference * (1 - pct / 100);

          return (
            <button
              key={day.dateStr}
              type="button"
              role="tab"
              aria-selected={day.isSelected}
              className={`day-pill-btn ${day.isSelected ? 'active' : ''}`}
              onClick={() => setSelectedDate(day.dateStr)}
              title={`${day.dayName}, ${formatShortDate(day.dateStr)} (${pct}%)`}
            >
              <span className="day-pill-name">{day.shortName.slice(0, 1)}</span>

              <div className="day-arc-wrap">
                <svg className="day-arc-svg" width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
                  <circle
                    className="day-arc-track"
                    cx="17"
                    cy="17"
                    r={arcRadius}
                    fill="none"
                    strokeWidth="2.25"
                  />
                  {pct > 0 && (
                    <circle
                      className={`day-arc-fill ${prog.qualified ? 'qualified' : ''}`}
                      cx="17"
                      cy="17"
                      r={arcRadius}
                      fill="none"
                      strokeWidth="2.25"
                      strokeDasharray={arcCircumference}
                      strokeDashoffset={strokeOffset}
                      strokeLinecap="round"
                    />
                  )}
                </svg>
                <span className="day-pill-num font-mono">{day.dayNumber}</span>
              </div>

              <span className={`day-pill-dot ${day.isToday ? 'visible' : ''}`} aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
