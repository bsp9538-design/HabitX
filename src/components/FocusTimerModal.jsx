import React, { useState, useEffect, useRef } from 'react';
import { X, Play, Pause, RotateCcw, CheckCircle2, Timer, Maximize2, Minimize2, Coffee } from 'lucide-react';
import { getTaskDurationMinutes } from '../utils/timeUtils';
import { useHabitix } from '../context/useHabitix';
import { useEscapeKey } from '../hooks/useEscapeKey';

const DEFAULT_TITLE = 'Habitix — Build habits. Build yourself.';

function playCompletionChime(soundEnabled) {
  if (!soundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.12, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.36);
    });
  } catch {
    // Audio playback optional
  }
}

function FocusTimerBody({ task, onClose, onFinish }) {
  const { effectsPrefs } = useHabitix();
  const taskDuration = getTaskDurationMinutes(task);
  const initialFocusMins = taskDuration && taskDuration <= 180 ? taskDuration : 25;

  const [mode, setMode] = useState('focus'); // 'focus' | 'short_break' | 'long_break'
  const [durationMins, setDurationMins] = useState(initialFocusMins);
  const [secondsLeft, setSecondsLeft] = useState(initialFocusMins * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [autoComplete, setAutoComplete] = useState(true);
  const [hasFinished, setHasFinished] = useState(false);
  const [cycleCount, setCycleCount] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEscapeKey(true, onClose);

  useEffect(() => {
    const handleSpaceToggle = (e) => {
      if (e.code !== 'Space') return;
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button') {
        return;
      }
      e.preventDefault();
      setIsRunning((r) => !r);
    };

    window.addEventListener('keydown', handleSpaceToggle);
    return () => window.removeEventListener('keydown', handleSpaceToggle);
  }, []);

  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    if (!isRunning) {
      document.title = DEFAULT_TITLE;
      return undefined;
    }

    const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const secs = String(secondsLeft % 60).padStart(2, '0');
    document.title = `${mins}:${secs} • ${mode === 'focus' ? task.title : 'Break'} | Habitix`;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsRunning(false);
          setHasFinished(true);
          playCompletionChime(effectsPrefs.soundEnabled);
          if (mode === 'focus') {
            onFinishRef.current(durationMins, autoComplete);
            setCycleCount((c) => c + 1);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning, secondsLeft, durationMins, autoComplete, mode, task.title, effectsPrefs.soundEnabled]);

  useEffect(() => {
    return () => {
      document.title = DEFAULT_TITLE;
    };
  }, []);

  const switchMode = (nextMode) => {
    setIsRunning(false);
    setHasFinished(false);
    setMode(nextMode);
    const nextMins =
      nextMode === 'short_break' ? 5 : nextMode === 'long_break' ? 15 : initialFocusMins;
    setDurationMins(nextMins);
    setSecondsLeft(nextMins * 60);
  };

  const handleSelectPreset = (mins) => {
    setIsRunning(false);
    setHasFinished(false);
    setMode('focus');
    setDurationMins(mins);
    setSecondsLeft(mins * 60);
  };

  const handleReset = () => {
    setIsRunning(false);
    setHasFinished(false);
    setSecondsLeft(durationMins * 60);
  };

  const handleFinishEarly = () => {
    const elapsedMins = Math.max(1, Math.round((durationMins * 60 - secondsLeft) / 60) || durationMins);
    setIsRunning(false);
    if (mode === 'focus') {
      onFinish(elapsedMins, autoComplete);
    }
    onClose();
  };

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsDisplay = String(secondsLeft % 60).padStart(2, '0');
  const totalSeconds = Math.max(1, durationMins * 60);
  const progressPct = Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100);
  const timerRingRadius = 70;
  const timerRingCircumference = 2 * Math.PI * timerRingRadius;
  const timerRingOffset = timerRingCircumference * (1 - progressPct / 100);

  const presets = [15, 25, 45, 60];
  if (taskDuration && taskDuration <= 180 && !presets.includes(taskDuration)) {
    presets.unshift(taskDuration);
  }

  return (
    <div
      className={`modal-backdrop ${isFullscreen ? 'focus-fullscreen-backdrop' : ''}`}
      onClick={isFullscreen ? undefined : onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`modal-dialog ${isFullscreen ? 'focus-fullscreen-dialog' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {mode === 'focus' ? <Timer size={20} color="var(--teal)" /> : <Coffee size={20} color="var(--coral)" />}
            <h3 className="modal-title">Pomodoro Focus</h3>
            <span className="badge-pill font-mono" style={{ backgroundColor: 'var(--yellow-light)', color: 'var(--text-primary)' }}>
              #{cycleCount}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              className="btn-icon btn-secondary"
              onClick={() => setIsFullscreen((f) => !f)}
              aria-label={isFullscreen ? 'Exit distraction-free mode' : 'Enter distraction-free mode'}
              title={isFullscreen ? 'Exit focus mode' : 'Distraction-free focus mode'}
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
            <button
              type="button"
              className="btn-icon btn-secondary"
              onClick={onClose}
              aria-label="Close focus timer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Pomodoro Mode Tabs */}
        <div className="pomodoro-mode-tabs" role="tablist" aria-label="Pomodoro mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'focus'}
            className={`pomodoro-mode-tab ${mode === 'focus' ? 'active' : ''}`}
            onClick={() => switchMode('focus')}
          >
            Focus
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'short_break'}
            className={`pomodoro-mode-tab ${mode === 'short_break' ? 'active' : ''}`}
            onClick={() => switchMode('short_break')}
          >
            Short Break (5m)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'long_break'}
            className={`pomodoro-mode-tab ${mode === 'long_break' ? 'active' : ''}`}
            onClick={() => switchMode('long_break')}
          >
            Long Break (15m)
          </button>
        </div>

        <div className="focus-task-banner">
          <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
            {mode === 'focus' ? 'Focusing on' : 'Taking a break after'}
          </div>
          <div style={{ fontSize: '1.05rem', fontWeight: 900, color: 'var(--text-primary)' }}>
            {task.title}
          </div>
        </div>

        {/* Presets (shown in focus mode) */}
        {mode === 'focus' && (
          <div className="focus-presets-row" role="group" aria-label="Timer duration presets">
            {presets.map((mins) => (
              <button
                key={mins}
                type="button"
                className={`focus-preset-chip font-mono ${durationMins === mins ? 'active' : ''}`}
                onClick={() => handleSelectPreset(mins)}
              >
                {mins}m
              </button>
            ))}
          </div>
        )}

        {/* Countdown Clock */}
        <div className={`focus-clock-box ${mode !== 'focus' ? 'is-break' : ''}`}>
          <div className="focus-ring-wrap">
            <svg className="focus-ring-svg" width="164" height="164" viewBox="0 0 164 164" aria-hidden="true">
              <circle
                className="focus-ring-track"
                cx="82"
                cy="82"
                r={timerRingRadius}
                fill="none"
                strokeWidth="8"
              />
              <circle
                className={`focus-ring-fill ${mode !== 'focus' ? 'is-break' : ''}`}
                cx="82"
                cy="82"
                r={timerRingRadius}
                fill="none"
                strokeWidth="8"
                strokeDasharray={timerRingCircumference}
                strokeDashoffset={timerRingOffset}
                strokeLinecap="round"
              />
            </svg>
            <div className="focus-clock-digits font-mono">
              {minsDisplay}:{secsDisplay}
            </div>
          </div>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
            Press <kbd className="font-mono">Space</kbd> to {isRunning ? 'pause' : 'start'}
          </div>
          {hasFinished && (
            <div style={{ marginTop: '8px', fontSize: '0.85rem', fontWeight: 800, color: 'var(--teal)' }}>
              {mode === 'focus'
                ? `Session complete! Logged ${durationMins}m. Ready for a break?`
                : 'Break finished! Ready to focus.'}
            </div>
          )}
        </div>

        {mode === 'focus' && (
          <label className="focus-autocomplete-toggle">
            <input
              type="checkbox"
              checked={autoComplete}
              onChange={(e) => setAutoComplete(e.target.checked)}
            />
            <span>Auto-complete task when focus session finishes</span>
          </label>
        )}

        <div className="focus-controls-row">
          <button
            type="button"
            className="btn-primary"
            style={{ flex: 1 }}
            onClick={() => setIsRunning((r) => !r)}
          >
            {isRunning ? <Pause size={17} /> : <Play size={17} />}
            <span>{isRunning ? 'Pause' : secondsLeft < totalSeconds ? 'Resume' : mode === 'focus' ? 'Start Focus' : 'Start Break'}</span>
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={handleReset}
            title="Reset timer"
            aria-label="Reset timer"
          >
            <RotateCcw size={16} />
          </button>

          {mode === 'focus' && (
            <button
              type="button"
              className="btn-yellow"
              onClick={handleFinishEarly}
              title="Log session & finish"
            >
              <CheckCircle2 size={16} />
              <span>Log & Done</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function FocusTimerModal({ isOpen, task, onClose, onFinish }) {
  if (!isOpen || !task) return null;
  return (
    <FocusTimerBody
      key={task.id}
      task={task}
      onClose={onClose}
      onFinish={onFinish}
    />
  );
}
