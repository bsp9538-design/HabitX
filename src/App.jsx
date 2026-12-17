import React, { useEffect } from 'react';
import { HabitixProvider } from './context/HabitixContext';
import { useHabitix } from './context/useHabitix';
import Header from './components/Header';
import Navigation from './components/Navigation';
import TodayView from './components/TodayView';
import WeekView from './components/WeekView';
import ProgressView from './components/ProgressView';
import SettingsView from './components/SettingsView';
import EditTasksView from './components/EditTasksView';
import './App.css';

function MainContent() {
  const {
    activeTab,
    setActiveTab,
    goToToday,
    changeDateByDays,
    isTimetableEditorOpen,
    editorReturnTab,
    closeTimetableEditor,
    feedback,
    clearFeedback,
    pendingSyncCode,
    acceptPendingSync,
    dismissPendingSync,
  } = useHabitix();

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (isTimetableEditorOpen) return;

      const target = e.target;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (document.querySelector('[role="dialog"], .modal-overlay, .modal-backdrop')) {
        return;
      }

      const tabMap = {
        '1': 'today',
        '2': 'week',
        '3': 'progress',
        '4': 'settings',
      };

      if (tabMap[e.key]) {
        e.preventDefault();
        setActiveTab(tabMap[e.key]);
        return;
      }

      if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        goToToday();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        changeDateByDays(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        changeDateByDays(1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isTimetableEditorOpen, setActiveTab, goToToday, changeDateByDays]);

  return (
    <div className="app-wrapper">
      <Header />
      <Navigation />

      <main className="app-container" role="main">
        {pendingSyncCode && (
          <div className="card card-teal-edge" style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <strong>Sync Link Detected</strong>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Import the shared schedule and habit history onto this device?
              </p>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="btn-secondary" onClick={dismissPendingSync}>
                Dismiss
              </button>
              <button type="button" className="btn-primary" onClick={acceptPendingSync}>
                Import Sync
              </button>
            </div>
          </div>
        )}

        {isTimetableEditorOpen ? (
          <EditTasksView
            onBack={closeTimetableEditor}
            returnLabel={editorReturnTab === 'today' ? 'Back to Today' : 'Back to Settings'}
          />
        ) : (
          <>
            {activeTab === 'today' && <TodayView />}
            {activeTab === 'week' && <WeekView />}
            {activeTab === 'progress' && <ProgressView />}
            {activeTab === 'settings' && <SettingsView />}
          </>
        )}
      </main>

      {feedback && (
        <div
          className={`feedback-toast ${feedback.type === 'error' ? 'error' : ''}`}
          role="status"
          aria-live="polite"
        >
          <span>{feedback.message}</span>
          {feedback.onUndo && (
            <button
              type="button"
              className="feedback-undo-btn"
              onClick={() => {
                feedback.onUndo();
                clearFeedback();
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <HabitixProvider>
      <MainContent />
    </HabitixProvider>
  );
}
