import { Moon, Sun } from 'lucide-react';
import type { NavTab, ThemeMode } from '../types/habitx';
import { formatHeaderSubtitle } from '../utils/date';

interface HeaderProps {
  activeTab: NavTab;
  selectedDate: string;
  momentumPoints: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onJumpToday: () => void;
}

const TAB_HEADINGS: Record<NavTab, string> = {
  today: 'Today',
  insights: 'Insights',
  rituals: 'Rituals',
};

export function Header({
  activeTab,
  selectedDate,
  momentumPoints,
  theme,
  onToggleTheme,
  onJumpToday,
}: HeaderProps) {
  const dateSubtitle = formatHeaderSubtitle(selectedDate);

  return (
    <header
      className="sticky top-0 z-30 flex items-center justify-between px-4 pt-4 pb-3 backdrop-blur-xl border-b"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 84%, transparent)',
        borderColor: 'var(--border-card)',
      }}
    >
      <button
        type="button"
        onClick={onJumpToday}
        className="flex items-center gap-3 text-left transition-all duration-200 active:scale-[0.98] cursor-pointer"
        aria-label="HabitX — Return to Today"
      >
        {/* Minimalist Geometric "X" Instrument Mark */}
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bento-surface"
          aria-hidden="true"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path
              d="M5 5L19 19"
              stroke="var(--text-primary)"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M19 5L5 19"
              stroke="var(--accent-primary)"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <div className="flex flex-col leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="micro-label" style={{ fontSize: '10px', color: 'var(--accent-primary)' }}>
              HabitX
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <h1
              className="text-[24px] font-bold tracking-[-0.025em] leading-none"
              style={{ color: 'var(--text-primary)' }}
            >
              {TAB_HEADINGS[activeTab]}
            </h1>
            <span
              className="text-xs font-medium font-mono-tabular"
              style={{ color: 'var(--text-secondary)' }}
            >
              {dateSubtitle}
            </span>
          </div>
        </div>
      </button>

      <div className="flex items-center gap-2 shrink-0">
        {/* Dynamic Momentum Points Pill */}
        <div
          className="bento-surface inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[11px] font-bold font-mono-tabular"
          title="Dynamic Momentum Score"
          aria-label={`Momentum Score: ${momentumPoints} points`}
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor: 'var(--accent-primary)',
              boxShadow: 'var(--accent-glow)',
            }}
            aria-hidden="true"
          />
          <span style={{ color: 'var(--text-primary)' }}>{momentumPoints} PTS</span>
        </div>

        {/* Light / Dark Theme Switcher */}
        <button
          type="button"
          onClick={onToggleTheme}
          className="bento-surface flex h-9 w-9 items-center justify-center rounded-full transition-all duration-200 active:scale-[0.98] cursor-pointer"
          style={{ color: 'var(--text-primary)' }}
          aria-label={`Switch to ${theme === 'dark' ? 'Swiss Light' : 'Obsidian Dark'} theme`}
          title={`Switch to ${theme === 'dark' ? 'Swiss Light' : 'Obsidian Dark'} mode`}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  );
}
