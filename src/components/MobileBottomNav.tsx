import { BarChart3, CalendarDays, CheckSquare, SlidersHorizontal } from 'lucide-react';
import type { NavTab } from '../types/habitx.ts';

interface MobileBottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

const ITEMS: { id: NavTab; label: string; icon: typeof CheckSquare }[] = [
  { id: 'today', label: 'Today', icon: CheckSquare },
  { id: 'week', label: 'Week', icon: CalendarDays },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'manage', label: 'Manage', icon: SlidersHorizontal },
];

export function MobileBottomNav({ activeTab, onSelectTab }: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t px-2 pt-1.5 pb-[calc(8px+env(safe-area-inset-bottom,0px))] backdrop-blur-lg md:hidden"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-card) 92%, transparent)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            aria-current={active ? 'page' : undefined}
            className="flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition-colors cursor-pointer"
            style={{
              color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
              backgroundColor: active ? 'var(--accent-primary-soft)' : 'transparent',
            }}
          >
            <Icon size={18} strokeWidth={active ? 2.4 : 1.9} />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
