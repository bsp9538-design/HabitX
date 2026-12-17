import React from 'react';
import { CheckSquare, Activity, Layers, Plus } from 'lucide-react';
import { useHabitix } from '../context/useHabitix';

const DOCK_ITEMS = [
  { id: 'today', label: 'Today', icon: CheckSquare },
  { id: 'progress', label: 'Insights', icon: Activity },
  { id: 'rituals', label: 'Rituals', icon: Layers },
];

export default function Navigation() {
  const { activeTab, setActiveTab, openQuickAdd, isTimetableEditorOpen } = useHabitix();

  const resolvedActive = isTimetableEditorOpen || activeTab === 'week' || activeTab === 'settings'
    ? 'rituals'
    : activeTab;

  return (
    <div className="floating-dock-shell">
      <nav className="floating-glass-dock" aria-label="Primary Navigation">
        {DOCK_ITEMS.slice(0, 2).map((item) => {
          const Icon = item.icon;
          const isActive = resolvedActive === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`dock-tab-btn ${isActive ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={18} strokeWidth={isActive ? 2.4 : 2} />
              <span>{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          className="dock-quick-add-btn"
          onClick={openQuickAdd}
          title="Add New Ritual (N)"
          aria-label="Add new habit or task"
        >
          <Plus size={22} strokeWidth={2.75} />
        </button>

        {DOCK_ITEMS.slice(2).map((item) => {
          const Icon = item.icon;
          const isActive = resolvedActive === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`dock-tab-btn ${isActive ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={18} strokeWidth={isActive ? 2.4 : 2} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
