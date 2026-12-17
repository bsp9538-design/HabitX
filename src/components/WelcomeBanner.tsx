import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { DayProgressSummary } from '../types/habitx.ts';

interface WelcomeBannerProps {
  userName?: string;
  progress: DayProgressSummary;
  currentStreak: number;
  isToday: boolean;
}

function getTimeGreeting(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getContextualSummary(
  progress: DayProgressSummary,
  currentStreak: number,
  isToday: boolean
): string {
  if (progress.isRestDay) {
    return 'Rest Day active — recharge while your streak stays protected.';
  }
  if (progress.totalCount === 0) {
    return 'Clean slate today. Add a habit or routine whenever you are ready.';
  }
  if (progress.percentage === 100) {
    return currentStreak > 0
      ? `All ${progress.totalCount} habits complete — ${currentStreak}-day streak going strong.`
      : `All ${progress.totalCount} habits complete. Outstanding momentum!`;
  }
  const remaining = progress.totalCount - progress.completedCount;
  if (!isToday) {
    return `${progress.completedCount} of ${progress.totalCount} habits completed on this day.`;
  }
  if (progress.completedCount === 0) {
    return `You have ${progress.totalCount} habits lined up today — start with a quick win.`;
  }
  return `${progress.completedCount} of ${progress.totalCount} completed · ${remaining} remaining${
    currentStreak > 0 ? ` · ${currentStreak}d streak active` : ''
  }.`;
}

export function WelcomeBanner({
  userName = '',
  progress,
  currentStreak,
  isToday,
}: WelcomeBannerProps) {
  const [hour, setHour] = useState(() => new Date().getHours());

  useEffect(() => {
    const id = setInterval(() => setHour(new Date().getHours()), 60000);
    return () => clearInterval(id);
  }, []);

  const cleanName = userName.trim();
  const greeting = getTimeGreeting(hour);
  const headingText = cleanName ? `${greeting}, ${cleanName}` : `${greeting}!`;
  const summaryText = getContextualSummary(progress, currentStreak, isToday);

  return (
    <section
      aria-label="Personal Welcome Message"
      className="studio-card rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4"
      style={{
        background:
          'linear-gradient(135deg, var(--accent-primary-soft) 0%, var(--bg-card) 58%, var(--accent-success-soft) 100%)',
      }}
    >
      <div className="flex items-start gap-3">
        <div
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--accent-primary)',
          }}
          aria-hidden="true"
        >
          <Sparkles size={17} />
        </div>

        <div className="min-w-0">
          <h2
            className="truncate text-base font-bold tracking-tight sm:text-lg"
            style={{ color: 'var(--text-primary)' }}
          >
            {headingText}
          </h2>
          <p className="mt-0.5 text-xs font-medium sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
            {summaryText}
          </p>
        </div>
      </div>
    </section>
  );
}
