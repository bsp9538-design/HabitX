import React, { useState, useRef } from 'react';
import {
  Sun,
  Moon,
  Bell,
  BellOff,
  Download,
  Upload,
  Trash2,
  Smartphone,
  Calendar,
  ChevronRight,
  Tag,
  Plus,
  Share2,
  Copy,
  Link,
  Keyboard,
} from 'lucide-react';
import { useHabitix } from '../context/useHabitix';
import ResetConfirmModal from './ResetConfirmModal';
import { exportDataAsJSON, encodeSyncPayload } from '../utils/storage';

const CATEGORY_COLOR_SWATCHES = ['#00E599', '#3B82F6', '#FF9F1C', '#F43F5E', '#8B5CF6', '#0EA5E9', '#EC4899'];

export default function SettingsView() {
  const {
    theme,
    toggleTheme,
    notificationsEnabled,
    toggleNotifications,
    reminderPrefs,
    updateReminderPrefs,
    streakThreshold,
    updateStreakThreshold,
    effectsPrefs,
    updateEffectsPrefs,
    sendTestNotification,
    customCategories,
    addCustomCategory,
    deleteCustomCategory,
    resetAllData,
    importBackup,
    importSyncCode,
    installPwa,
    openTimetableEditor,
    showFeedback,
  } = useHabitix();

  const [isResetAllModalOpen, setIsResetAllModalOpen] = useState(false);
  const [importStatus, setImportStatus] = useState('');
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('✨');
  const [newCatAccent, setNewCatAccent] = useState('#00E599');
  const [syncInput, setSyncInput] = useState('');
  const fileInputRef = useRef(null);

  const handleCreateCategory = (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    addCustomCategory({
      label: newCatName.trim(),
      icon: newCatIcon.trim() || '✨',
      accent: newCatAccent,
    });
    setNewCatName('');
    setNewCatIcon('✨');
  };

  const handleCopySyncCode = async () => {
    try {
      const code = encodeSyncPayload();
      await navigator.clipboard.writeText(code);
      showFeedback('Sync code copied to clipboard!');
    } catch {
      showFeedback('Could not access clipboard', 'error');
    }
  };

  const handleCopySyncLink = async () => {
    try {
      const code = encodeSyncPayload();
      const url = `${window.location.origin}${window.location.pathname}#sync=${encodeURIComponent(code)}`;
      await navigator.clipboard.writeText(url);
      showFeedback('Shareable sync link copied!');
    } catch {
      showFeedback('Could not copy sync link', 'error');
    }
  };

  const handleImportSyncCode = (e) => {
    e.preventDefault();
    if (!syncInput.trim()) return;
    try {
      const raw = syncInput.trim();
      const code = raw.includes('#sync=') ? decodeURIComponent(raw.split('#sync=')[1]) : raw;
      importSyncCode(code);
      setSyncInput('');
      setImportStatus('Synced data imported successfully!');
      setTimeout(() => setImportStatus(''), 4000);
    } catch {
      setImportStatus('Invalid sync code. Please check and try again.');
      setTimeout(() => setImportStatus(''), 4000);
    }
  };

  const handleExportData = () => {
    const jsonStr = exportDataAsJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `habitix-backup-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result;
        importBackup(text);
        setImportStatus('Backup restored successfully!');
        setTimeout(() => setImportStatus(''), 4000);
      } catch (error) {
        console.warn('Import failed:', error);
        setImportStatus('Error importing data. Please check JSON format.');
        setTimeout(() => setImportStatus(''), 4000);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="settings-view-wrapper">
      {/* 1. Custom Timetable & Schedule Section */}
      <div className="card settings-section-card card-teal-edge">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div className="settings-info-col" style={{ maxWidth: '580px' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 900, textTransform: 'uppercase', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Calendar size={18} color="var(--teal)" />
              <span>Edit Tasks & Timetable</span>
            </h3>
            <span className="settings-item-desc">
              Customize your recurring daily routine for Monday through Sunday. Add tasks for all week, weekdays (Mon–Fri), or separate days.
            </span>
          </div>

          <button
            type="button"
            className="btn-primary"
            onClick={() => openTimetableEditor('settings')}
            style={{ padding: '10px 20px', fontSize: '0.92rem' }}
          >
            <span>Edit Tasks</span>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* 2. Visual & Interface Preferences */}
      <div className="card settings-section-card">
        <h3 style={{ fontSize: '1.1rem', fontWeight: 900, textTransform: 'uppercase', marginBottom: '14px' }}>
          Appearance & Notifications
        </h3>

        {/* Theme Toggle */}
        <div className="settings-row">
          <div className="settings-info-col">
            <span className="settings-item-title">App Theme</span>
            <span className="settings-item-desc">
              Currently using <strong>{theme === 'light' ? 'Porcelain Studio (Light)' : 'Midnight Bento (Dark)'}</strong> theme
            </span>
          </div>

          <button
            type="button"
            className="btn-secondary"
            onClick={toggleTheme}
            style={{ minWidth: '130px' }}
          >
            {theme === 'light' ? (
              <>
                <Moon size={16} />
                <span>Dark Mode</span>
              </>
            ) : (
              <>
                <Sun size={16} />
                <span>Light Mode</span>
              </>
            )}
          </button>
        </div>

        {/* Notifications Toggle */}
        <div className="settings-row">
          <div className="settings-info-col">
            <span className="settings-item-title">Browser Notifications</span>
            <span className="settings-item-desc">
              Get upcoming task alerts and streak reminders before 8:00 PM
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={notificationsEnabled ? 'btn-primary' : 'btn-secondary'}
              onClick={toggleNotifications}
              style={{ minWidth: '130px' }}
            >
              {notificationsEnabled ? (
                <>
                  <Bell size={16} />
                  <span>Enabled</span>
                </>
              ) : (
                <>
                  <BellOff size={16} />
                  <span>Disabled</span>
                </>
              )}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={sendTestNotification}
              style={{ fontSize: '0.82rem', padding: '8px 12px' }}
            >
              Test Alert
            </button>
          </div>
        </div>

        {/* Reminder Timing */}
        {notificationsEnabled && (
          <>
            <div className="settings-row">
              <div className="settings-info-col">
                <span className="settings-item-title">Task Reminder Timing</span>
                <span className="settings-item-desc">
                  When to notify before a scheduled task starts
                </span>
              </div>

              <select
                className="form-select"
                value={reminderPrefs.leadMinutes}
                onChange={(e) => updateReminderPrefs({ leadMinutes: Number(e.target.value) })}
                aria-label="Task reminder lead time"
              >
                <option value={0}>At start time</option>
                <option value={5}>5 minutes before</option>
                <option value={10}>10 minutes before</option>
                <option value={15}>15 minutes before</option>
              </select>
            </div>

            <div className="settings-row">
              <div className="settings-info-col">
                <span className="settings-item-title">Evening Streak Reminder</span>
                <span className="settings-item-desc">
                  Alert after 8:00 PM if today&apos;s completion is below {streakThreshold}%
                </span>
              </div>

              <button
                type="button"
                className={reminderPrefs.eveningStreakAlert ? 'btn-primary' : 'btn-secondary'}
                onClick={() => updateReminderPrefs({ eveningStreakAlert: !reminderPrefs.eveningStreakAlert })}
                style={{ minWidth: '110px' }}
              >
                {reminderPrefs.eveningStreakAlert ? 'On' : 'Off'}
              </button>
            </div>
          </>
        )}

        {/* Daily Streak Target */}
        <div className="settings-row">
          <div className="settings-info-col">
            <span className="settings-item-title">Daily Streak Target</span>
            <span className="settings-item-desc">
              Minimum daily completion percentage required to keep your streak alive
            </span>
          </div>

          <select
            className="form-select font-mono"
            value={streakThreshold}
            onChange={(e) => updateStreakThreshold(Number(e.target.value))}
            aria-label="Daily streak target percentage"
          >
            <option value={70}>70%</option>
            <option value={80}>80% (Default)</option>
            <option value={90}>90%</option>
            <option value={100}>100%</option>
          </select>
        </div>

        {/* Confetti & Timer Sound Effects */}
        <div className="settings-row" style={{ borderBottom: 'none' }}>
          <div className="settings-info-col">
            <span className="settings-item-title">Celebration &amp; Timer Audio</span>
            <span className="settings-item-desc">
              Toggle completion confetti and Pomodoro chime sound
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={effectsPrefs.confettiEnabled ? 'btn-primary' : 'btn-secondary'}
              onClick={() => updateEffectsPrefs({ confettiEnabled: !effectsPrefs.confettiEnabled })}
              style={{ fontSize: '0.82rem', padding: '8px 12px' }}
            >
              Confetti: {effectsPrefs.confettiEnabled ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              className={effectsPrefs.soundEnabled ? 'btn-primary' : 'btn-secondary'}
              onClick={() => updateEffectsPrefs({ soundEnabled: !effectsPrefs.soundEnabled })}
              style={{ fontSize: '0.82rem', padding: '8px 12px' }}
            >
              Chime: {effectsPrefs.soundEnabled ? 'On' : 'Off'}
            </button>
          </div>
        </div>
      </div>

      {/* 2b. Custom Categories Manager */}
      <div className="card settings-section-card">
        <h3 style={{ fontSize: '1.1rem', fontWeight: 900, textTransform: 'uppercase', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Tag size={18} color="var(--teal)" />
          <span>Custom Categories</span>
        </h3>
        <p className="settings-item-desc" style={{ marginBottom: '14px' }}>
          Create your own task categories with custom emojis and colors.
        </p>

        <form onSubmit={handleCreateCategory} className="custom-cat-form">
          <input
            type="text"
            className="form-input custom-cat-emoji-input"
            value={newCatIcon}
            onChange={(e) => setNewCatIcon(e.target.value)}
            maxLength={4}
            aria-label="Category emoji"
            title="Emoji icon"
          />
          <input
            type="text"
            className="form-input"
            style={{ flex: 1, minWidth: '140px' }}
            placeholder="Category name (e.g. Music)"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            maxLength={30}
          />
          <div className="color-swatches-row" role="group" aria-label="Category color">
            {CATEGORY_COLOR_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                className={`color-swatch-btn ${newCatAccent === hex ? 'active' : ''}`}
                style={{ backgroundColor: hex }}
                onClick={() => setNewCatAccent(hex)}
                aria-label={`Select color ${hex}`}
              />
            ))}
          </div>
          <button type="submit" className="btn-primary">
            <Plus size={16} />
            <span>Add</span>
          </button>
        </form>

        {customCategories.length > 0 && (
          <div className="custom-categories-list">
            {customCategories.map((cat) => (
              <div key={cat.id} className="custom-category-chip" style={{ borderLeftColor: cat.accent }}>
                <span>{cat.icon}</span>
                <strong>{cat.label}</strong>
                <button
                  type="button"
                  className="subtask-remove-btn"
                  onClick={() => deleteCustomCategory(cat.id)}
                  aria-label={`Delete category ${cat.label}`}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. PWA & Mobile Installation */}
      <div className="card settings-section-card card-teal-edge">
        <h3 style={{ fontSize: '1.1rem', fontWeight: 900, textTransform: 'uppercase', marginBottom: '14px' }}>
          Progressive Web App (PWA)
        </h3>

        <div className="settings-row">
          <div className="settings-info-col">
            <span className="settings-item-title">Add to Home Screen</span>
            <span className="settings-item-desc">
              Works 100% offline on mobile, tablet, or desktop without keeping your computer on
            </span>
          </div>

          <button
            type="button"
            className="btn-primary"
            onClick={installPwa}
          >
            <Smartphone size={16} />
            <span>Install Habitix</span>
          </button>
        </div>

        <div style={{ marginTop: '12px', fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5, borderTop: '1px solid var(--border-neutral)', paddingTop: '10px' }}>
          <strong>📱 How to install on mobile:</strong>
          <ul style={{ paddingLeft: '20px', marginTop: '6px' }}>
            <li><strong>iPhone (Safari):</strong> Tap the <em>Share</em> button at the bottom, then scroll down and tap <em>"Add to Home Screen"</em>.</li>
            <li><strong>Android (Chrome / Edge):</strong> Tap the <em>three dots (⋮)</em> at the top right, then tap <em>"Install App"</em> or <em>"Add to Home screen"</em>.</li>
          </ul>
        </div>
      </div>

      {/* 4. Data Management & Backups */}
      <div className="card settings-section-card">
        <h3 style={{ fontSize: '1.1rem', fontWeight: 900, textTransform: 'uppercase', marginBottom: '14px' }}>
          Data & Privacy
        </h3>

        {importStatus && (
          <div
            style={{
              backgroundColor: importStatus.includes('Error') ? 'var(--coral-light)' : 'var(--teal-light)',
              color: 'var(--primary-dark)',
              padding: '10px 14px',
              borderRadius: 'var(--radius-md)',
              border: '2px solid var(--border-dark)',
              marginBottom: '14px',
              fontWeight: 700,
              fontSize: '0.85rem',
            }}
          >
            {importStatus}
          </div>
        )}

        {/* Export Backup */}
        <div className="settings-row">
          <div className="settings-info-col">
            <span className="settings-item-title">Export Routine Data</span>
            <span className="settings-item-desc">
              Download your full habit checklist history and custom timetable as a JSON backup
            </span>
          </div>

          <button
            type="button"
            className="btn-secondary"
            onClick={handleExportData}
          >
            <Download size={16} />
            <span>Export JSON</span>
          </button>
        </div>

        {/* Import Backup */}
        <div className="settings-row">
          <div className="settings-info-col">
            <span className="settings-item-title">Import Routine Data</span>
            <span className="settings-item-desc">
              Restore previously exported habits, custom timetable, and history
            </span>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
            <button
              type="button"
              className="btn-secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={16} />
              <span>Import JSON</span>
            </button>
          </div>
        </div>

        {/* Cross-Device Sync (Copy Code / Link or Paste Code) */}
        <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div className="settings-info-col">
              <span className="settings-item-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Share2 size={15} color="var(--teal)" />
                <span>Cross-Device Sync</span>
              </span>
              <span className="settings-item-desc">
                Transfer your schedule and progress between phone and laptop using a sync code or link
              </span>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" className="btn-secondary" onClick={handleCopySyncCode}>
                <Copy size={15} />
                <span>Copy Code</span>
              </button>
              <button type="button" className="btn-secondary" onClick={handleCopySyncLink}>
                <Link size={15} />
                <span>Copy Link</span>
              </button>
            </div>
          </div>

          <form onSubmit={handleImportSyncCode} style={{ display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
            <input
              type="text"
              className="form-input font-mono"
              style={{ flex: 1, minWidth: '180px', fontSize: '0.82rem' }}
              placeholder="Paste sync code or #sync= link here..."
              value={syncInput}
              onChange={(e) => setSyncInput(e.target.value)}
            />
            <button type="submit" className="btn-primary">
              Restore Sync
            </button>
          </form>
        </div>

        {/* Reset All Data */}
        <div className="settings-row" style={{ borderBottom: 'none' }}>
          <div className="settings-info-col">
            <span className="settings-item-title" style={{ color: 'var(--coral)' }}>
              Reset All Application Data
            </span>
            <span className="settings-item-desc">
              Permanently delete all custom tasks, history, and streaks. Requires typing confirmation.
            </span>
          </div>

          <button
            type="button"
            className="btn-destructive"
            onClick={() => setIsResetAllModalOpen(true)}
          >
            <Trash2 size={16} />
            <span>Reset All</span>
          </button>
        </div>
      </div>

      {/* Keyboard Shortcuts Card */}
      <div className="card" style={{ marginBottom: '20px' }}>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 900, textTransform: 'uppercase', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Keyboard size={18} />
          <span>Keyboard Shortcuts</span>
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px' }}>
          {[
            { keys: '1 – 3', label: 'Today / Insights / Rituals' },
            { keys: 'N', label: 'Quick-add new habit' },
            { keys: 'T', label: 'Jump to Today' },
            { keys: '← / →', label: 'Previous / Next day' },
            { keys: 'Space', label: 'Start / Pause Pomodoro timer' },
            { keys: 'Esc', label: 'Close open modal dialog' },
          ].map((item) => (
            <div
              key={item.keys}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                padding: '10px 12px',
                backgroundColor: 'var(--bg-subtle)',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-neutral)',
              }}
            >
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                {item.label}
              </span>
              <kbd
                className="font-mono"
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  padding: '3px 8px',
                  borderRadius: '6px',
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-neutral)',
                  color: 'var(--text-primary)',
                  whiteSpace: 'nowrap',
                }}
              >
                {item.keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>

      {/* App Metadata Card */}
      <div className="card" style={{ textAlign: 'center', padding: '22px' }}>
        <h4 style={{ fontSize: '1rem', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '4px' }}>
          HabitX
        </h4>
        <p style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
          Tactile Obsidian &amp; Bioluminescent Momentum Instrument
        </p>
        <div className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          v2.0 • Local-first Offline Instrument
        </div>
      </div>

      {/* Reset All Confirmation Modal */}
      <ResetConfirmModal
        isOpen={isResetAllModalOpen}
        onClose={() => setIsResetAllModalOpen(false)}
        onConfirm={resetAllData}
        title="Reset All Data?"
        message="This will permanently wipe all your habit records, custom tasks, streaks, and checkmarks across all dates. This action cannot be undone."
        confirmWord="RESET"
        confirmButtonText="Erase Everything"
        isDestructive={true}
      />
    </div>
  );
}
