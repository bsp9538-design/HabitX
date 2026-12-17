import React from 'react';
import { Sun, Moon, Download } from 'lucide-react';
import { useHabitix } from '../context/useHabitix';
import { formatShortDate, getDayShortName, getTodayISO } from '../utils/dateUtils';

const TAB_TITLES = {
  today: 'Today',
  progress: 'Insights',
  rituals: 'Rituals',
  week: 'Week',
  settings: 'Settings',
};

export default function Header() {
  const {
    theme,
    toggleTheme,
    isInstallable,
    installPwa,
    activeTab,
    isTimetableEditorOpen,
    setActiveTab,
    goToToday,
    selectedDate,
    momentumScore,
  } = useHabitix();

  const headerDate = selectedDate || getTodayISO();
  const subtitle = `${getDayShortName(headerDate)}, ${formatShortDate(headerDate)}`;
  const heading = isTimetableEditorOpen ? 'Schedule' : (TAB_TITLES[activeTab] || 'Today');

  return (
    <header className="habitix-header" role="banner">
      <div className="header-inner">
        <button
          type="button"
          className="brand-home-btn"
          onClick={() => {
            goToToday();
            setActiveTab('today');
          }}
          title="HabitX — Return to Today"
          aria-label="HabitX home — Return to Today"
        >
          <div className="brand-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeOpacity="0.22" strokeWidth="2" />
              <path d="M12 2.5A9.5 9.5 0 1 1 3.8 16.8" stroke="var(--accent-mint)" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M9 9L15 15M15 9L9 15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </div>
          <div className="brand-text">
            <h1 className="brand-title">{heading}</h1>
            <p className="brand-tagline font-mono">{subtitle}</p>
          </div>
        </button>

        <div className="header-controls">
          <div
            className="momentum-score-pill font-mono"
            title="Momentum Score combines today's velocity and active streak consistency"
          >
            <span className="momentum-dot" aria-hidden="true" />
            <span>{momentumScore} PTS</span>
          </div>

          {isInstallable && (
            <button
              type="button"
              className="btn-icon btn-secondary"
              onClick={installPwa}
              title="Install HabitX App"
              aria-label="Install HabitX App"
            >
              <Download size={16} />
            </button>
          )}

          <button
            type="button"
            className="btn-icon btn-secondary header-theme-btn"
            onClick={toggleTheme}
            title={`Switch to ${theme === 'dark' ? 'Warm Alabaster (Light)' : 'Midnight Carbon (Dark)'} mode`}
            aria-label={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>
    </header>
  );
}
