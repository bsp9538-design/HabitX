import React, { useState } from 'react';
import { CalendarDays, SlidersHorizontal, Settings as SettingsIcon } from 'lucide-react';
import { useHabitix } from '../context/useHabitix';
import WeekView from './WeekView';
import EditTasksView from './EditTasksView';
import SettingsView from './SettingsView';

const SUB_TABS = [
  { id: 'schedule', label: 'Schedule', icon: SlidersHorizontal },
  { id: 'week', label: 'Week', icon: CalendarDays },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

export default function RitualsView({ initialSubTab = 'schedule' }) {
  const { setActiveTab } = useHabitix();
  const [subTab, setSubTab] = useState(initialSubTab);

  return (
    <div className="rituals-view-wrapper">
      <div className="rituals-subtab-bar" role="tablist" aria-label="Rituals sections">
        {SUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`rituals-subtab-btn ${active ? 'active' : ''}`}
              onClick={() => setSubTab(tab.id)}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {subTab === 'schedule' && (
        <EditTasksView onBack={() => setActiveTab('today')} returnLabel="Back to Today" />
      )}
      {subTab === 'week' && <WeekView />}
      {subTab === 'settings' && <SettingsView />}
    </div>
  );
}
