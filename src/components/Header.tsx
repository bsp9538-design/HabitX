import { Calendar, Moon, Plus, Sun, Timer } from 'lucide-react';
import type { NavTab, ThemeMode } from '../types/habitx.ts';
import { formatDisplayDate, getTodayISO } from '../utils/date.ts';

interface HeaderProps {
  activeTab: NavTab;
  theme: ThemeMode;
  focusSecondsLeft: number | null;
  focusRunning: boolean;
  onSelectTab: (tab: NavTab) => void;
  onToggleTheme: () => void;
  onOpenNewHabit: () => void;
  onJumpToday: () => void;
}

const NAV_TABS: { id: NavTab; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'Week' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'manage', label: 'Manage' },
];

export function Header({
  activeTab,
  theme,
  focusSecondsLeft,
  focusRunning,
  onSelectTab,
  onToggleTheme,
  onOpenNewHabit,
  onJumpToday,
}: HeaderProps) {
  const todayFormatted = formatDisplayDate(getTodayISO());

  const focusLabel =
    focusSecondsLeft !== null
      ? `${String(Math.floor(focusSecondsLeft / 60)).padStart(2, '0')}:${String(focusSecondsLeft % 60).padStart(2, '0')}`
      : null;

  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-card) 86%, transparent)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand Left */}
        <button
          type="button"
          onClick={onJumpToday}
          className="flex items-center gap-3 text-left transition-opacity hover:opacity-90 cursor-pointer"
          aria-label="HabitX Home — Jump to Today"
        >
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
            style={{ background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-success))' }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M5 5L19 19" stroke="white" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M19 5L5 19" stroke="#A7F3D0" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <div className="text-base font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              HabitX
            </div>
            <div className="hidden items-center gap-1 text-[11px] font-medium sm:flex" style={{ color: 'var(--text-secondary)' }}>
              <Calendar size={11} />
              <span>{todayFormatted}</span>
            </div>
          </div>
        </button>

        {/* Desktop Center Segmented Navigation */}
        <nav
          aria-label="Main Navigation"
          className="hidden items-center gap-1 rounded-xl border p-1 md:flex"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          {NAV_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                aria-current={active ? 'page' : undefined}
                className="rounded-lg px-4 py-1.5 text-sm font-semibold transition-all duration-150 cursor-pointer"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--bg-card)',
                        color: 'var(--text-primary)',
                        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.08)',
                      }
                    : { color: 'var(--text-secondary)' }
                }
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {focusLabel && focusRunning && (
            <button
              type="button"
              onClick={() => onSelectTab('today')}
              className="hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold font-mono-tabular sm:inline-flex cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-primary-soft)',
                borderColor: 'color-mix(in srgb, var(--accent-primary) 30%, transparent)',
                color: 'var(--accent-primary)',
              }}
              title="Focus session active"
            >
              <Timer size={13} />
              <span>{focusLabel}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors sm:px-3 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
            aria-label={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} mode`}
            title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} mode`}
          >
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            <span className="hidden sm:inline">{theme === 'light' ? 'Dark' : 'Light'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenNewHabit}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold text-white shadow-sm transition-all active:scale-[0.98] cursor-pointer"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <Plus size={16} strokeWidth={2.5} />
            <span className="hidden sm:inline">New Habit</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>
      </div>
    </header>
  );
}
