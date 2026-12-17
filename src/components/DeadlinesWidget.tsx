import { useState } from 'react';
import { BookOpen, Check, Plus, Trash2 } from 'lucide-react';
import type { DeadlineItem } from '../types/habitx.ts';
import { getTodayISO, parseISODate } from '../utils/date.ts';

interface DeadlinesWidgetProps {
  deadlines: DeadlineItem[];
  onAddDeadline: (item: Omit<DeadlineItem, 'id' | 'completed'>) => void;
  onToggleDeadline: (id: string) => void;
  onDeleteDeadline: (id: string) => void;
}

function getDueBadge(dueDateStr: string, todayStr: string): { label: string; urgent: boolean } {
  const diff = Math.round((parseISODate(dueDateStr).getTime() - parseISODate(todayStr).getTime()) / 86400000);
  if (diff < 0) return { label: `${Math.abs(diff)}d late`, urgent: true };
  if (diff === 0) return { label: 'Today', urgent: true };
  if (diff === 1) return { label: 'Tomorrow', urgent: true };
  return { label: `${diff}d left`, urgent: false };
}

export function DeadlinesWidget({
  deadlines,
  onAddDeadline,
  onToggleDeadline,
  onDeleteDeadline,
}: DeadlinesWidgetProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('');
  const [dueDate, setDueDate] = useState(getTodayISO);
  const todayStr = getTodayISO();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dueDate) return;
    onAddDeadline({ title: title.trim(), tag: tag.trim() || undefined, dueDate });
    setTitle('');
    setTag('');
    setIsAdding(false);
  };

  return (
    <section className="studio-card rounded-2xl p-4" aria-label="Upcoming Milestones and Deadlines">
      <div className="mb-3 flex items-center justify-between">
        <span className="eyebrow flex items-center gap-1.5">
          <BookOpen size={12} style={{ color: 'var(--accent-coral)' }} />
          <span>Deadlines &amp; Goals</span>
        </span>
        <button
          type="button"
          onClick={() => setIsAdding((v) => !v)}
          className="inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <Plus size={12} />
          <span>{isAdding ? 'Close' : 'Add'}</span>
        </button>
      </div>

      {isAdding && (
        <form
          onSubmit={handleSubmit}
          className="mb-3 flex flex-col gap-2 rounded-xl border p-3"
          style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
        >
          <input
            type="text"
            placeholder="Milestone or exam title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="h-9 rounded-lg border px-2.5 text-xs outline-none"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Tag (e.g. Study)"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              className="h-9 rounded-lg border px-2.5 text-xs outline-none"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              required
              className="h-9 rounded-lg border px-2 text-xs font-mono-tabular outline-none"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
          <button
            type="submit"
            className="h-8 rounded-lg text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            Save Milestone
          </button>
        </form>
      )}

      {deadlines.length === 0 ? (
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
          No upcoming deadlines. Click Add to track exams or project dates.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {deadlines.map((item) => {
            const badge = getDueBadge(item.dueDate, todayStr);
            return (
              <div
                key={item.id}
                className="flex items-center gap-2.5 rounded-xl border px-3 py-2"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <button
                  type="button"
                  onClick={() => onToggleDeadline(item.id)}
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border cursor-pointer"
                  style={
                    item.completed
                      ? {
                          backgroundColor: 'var(--accent-success)',
                          borderColor: 'var(--accent-success)',
                          color: '#FFFFFF',
                        }
                      : {
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border-strong)',
                          color: 'transparent',
                        }
                  }
                  aria-label={`Mark ${item.title} ${item.completed ? 'pending' : 'complete'}`}
                >
                  <Check size={11} strokeWidth={3} />
                </button>

                <div className="min-w-0 flex-1">
                  <div
                    className={`truncate text-xs font-semibold ${item.completed ? 'line-through opacity-60' : ''}`}
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {item.tag ? `${item.tag} · ` : ''}
                    {item.title}
                  </div>
                </div>

                <span
                  className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold font-mono-tabular"
                  style={{
                    backgroundColor:
                      badge.urgent && !item.completed
                        ? 'var(--accent-coral-soft)'
                        : 'var(--accent-amber-soft)',
                    color:
                      badge.urgent && !item.completed
                        ? 'var(--accent-coral)'
                        : 'var(--accent-amber)',
                  }}
                >
                  {badge.label}
                </span>

                <button
                  type="button"
                  onClick={() => onDeleteDeadline(item.id)}
                  className="text-xs opacity-60 hover:opacity-100 cursor-pointer"
                  style={{ color: 'var(--text-secondary)' }}
                  aria-label={`Delete ${item.title}`}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
