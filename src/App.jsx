import React, { useEffect } from 'react';
import { HabitixProvider } from './context/HabitixContext';
import { useHabitix } from './context/useHabitix';
import Header from './components/Header';
import Navigation from './components/Navigation';
import TodayView from './components/TodayView';
import ProgressView from './components/ProgressView';
import RitualsView from './components/RitualsView';
import EditTasksView from './components/EditTasksView';
import AddTaskModal from './components/AddTaskModal';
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
    isQuickAddOpen,
    openQuickAdd,
    closeQuickAdd,
    addCustomTask,
    addTimetableTaskToDays,
    selectedDate,
    feedback,
    clearFeedback,
    pendingSyncCode,
    acceptPendingSync,
    dismissPendingSync,
  } = useHabitix();

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (isTimetableEditorOpen || isQuickAddOpen) return;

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
        '2': 'progress',
        '3': 'rituals',
        '4': 'settings',
      };

      if (tabMap[e.key]) {
        e.preventDefault();
        setActiveTab(tabMap[e.key]);
        return;
      }

      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        openQuickAdd();
      } else if (e.key === 't' || e.key === 'T') {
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
  }, [isTimetableEditorOpen, isQuickAddOpen, setActiveTab, openQuickAdd, goToToday, changeDateByDays]);

  return (
    <div className="device-stage-outer">
      <div className="device-stage-frame">
        <Header />

        <main className="app-container" role="main">
          {pendingSyncCode && (
            <div className="card card-teal-edge" style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <strong>Sync Link Detected</strong>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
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
              returnLabel={editorReturnTab === 'today' ? 'Back to Today' : 'Back to Rituals'}
            />
          ) : (
            <>
              {activeTab === 'today' && <TodayView />}
              {activeTab === 'progress' && <ProgressView />}
              {(activeTab === 'rituals' || activeTab === 'week' || activeTab === 'settings') && (
                <RitualsView
                  key={activeTab}
                  initialSubTab={
                    activeTab === 'week'
                      ? 'week'
                      : activeTab === 'settings'
                      ? 'settings'
                      : 'schedule'
                  }
                />
              )}
            </>
          )}
        </main>

        <Navigation />
      </div>

      {/* Global Quick-Add Modal triggered by Floating Dock "+" */}
      <AddTaskModal
        isOpen={isQuickAddOpen}
        onClose={closeQuickAdd}
        onSave={addCustomTask}
        onSaveRecurring={addTimetableTaskToDays}
        initialData={null}
        selectedDate={selectedDate}
      />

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
