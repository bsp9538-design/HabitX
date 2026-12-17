import { CheckSquare, Activity, Layers, Plus } from 'lucide-react';
import type { NavTab } from '../types/habitx';

interface BottomDockProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenQuickAdd: () => void;
}

const TABS: { id: NavTab; label: string; icon: typeof CheckSquare }[] = [
  { id: 'today', label: 'Today', icon: CheckSquare },
  { id: 'insights', label: 'Insights', icon: Activity },
  { id: 'rituals', label: 'Rituals', icon: Layers },
];

export function BottomDock({ activeTab, onSelectTab, onOpenQuickAdd }: BottomDockProps) {
  return (
    <div className="pointer-events-none fixed bottom-3 left-1/2 z-40 w-[calc(100%-24px)] max-w-[416px] -translate-x-1/2 pb-[env(safe-area-inset-bottom,0px)]">
      <nav
        aria-label="Floating Dock Navigation"
        className="pointer-events-auto grid grid-cols-[1fr_1fr_auto_1fr] items-center gap-1.5 rounded-full border p-1.5 backdrop-blur-xl"
        style={{
          backgroundColor: 'var(--dock-bg)',
          borderColor: 'var(--border-card)',
          boxShadow: 'var(--card-inner-shadow), var(--card-drop-shadow)',
        }}
      >
        {TABS.slice(0, 2).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className="flex flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10.5px] font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer"
              style={
                active
                  ? {
                      backgroundColor: 'var(--bg-card-elevated)',
                      color: 'var(--accent-primary)',
                    }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <Icon size={18} strokeWidth={active ? 2.4 : 1.9} />
              <span>{tab.label}</span>
            </button>
          );
        })}

        {/* Prominent Circular Quick-Add Button */}
        <button
          type="button"
          onClick={onOpenQuickAdd}
          aria-label="Add new habit"
          title="Quick-Add Habit"
          className="flex h-12 w-12 items-center justify-center rounded-full transition-all duration-200 active:scale-[0.98] cursor-pointer"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-contrast)',
            boxShadow: 'var(--accent-glow)',
          }}
        >
          <Plus size={22} strokeWidth={2.75} />
        </button>

        {TABS.slice(2).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className="flex flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10.5px] font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer"
              style={
                active
                  ? {
                      backgroundColor: 'var(--bg-card-elevated)',
                      color: 'var(--accent-primary)',
                    }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <Icon size={18} strokeWidth={active ? 2.4 : 1.9} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
