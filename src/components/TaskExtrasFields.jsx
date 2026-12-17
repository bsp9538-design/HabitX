import React, { useState } from 'react';
import { Plus, X, ChevronDown, ChevronUp, FileText } from 'lucide-react';

export default function TaskExtrasFields({
  notes,
  onChangeNotes,
  subtasks,
  onChangeSubtasks,
}) {
  const [newSubtask, setNewSubtask] = useState('');
  const [isOpen, setIsOpen] = useState(() => Boolean(notes?.trim()) || subtasks.length > 0);

  const handleAddSubtask = () => {
    const trimmed = newSubtask.trim();
    if (!trimmed) return;
    onChangeSubtasks([
      ...subtasks,
      {
        id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        title: trimmed,
      },
    ]);
    setNewSubtask('');
  };

  const handleRemoveSubtask = (id) => {
    onChangeSubtasks(subtasks.filter((s) => s.id !== id));
  };

  if (!isOpen) {
    return (
      <div className="form-group">
        <button
          type="button"
          className="btn-secondary"
          onClick={() => setIsOpen(true)}
          style={{
            justifyContent: 'space-between',
            width: '100%',
            minHeight: '42px',
            padding: '8px 12px',
            fontSize: '0.84rem',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={15} />
            <span>Add Notes &amp; Subtasks (Optional)</span>
          </span>
          <ChevronDown size={15} />
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="form-group">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <label className="form-label" htmlFor="task-notes-input" style={{ marginBottom: 0 }}>
            Notes (Optional)
          </label>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setIsOpen(false)}
            style={{ minHeight: '26px', padding: '2px 8px', fontSize: '0.72rem', boxShadow: 'none' }}
          >
            <ChevronUp size={13} />
            <span>Hide</span>
          </button>
        </div>
        <textarea
          id="task-notes-input"
          className="form-input task-notes-textarea"
          placeholder="e.g. Chapter 4 exercises, Push day workout..."
          value={notes}
          onChange={(e) => onChangeNotes(e.target.value)}
          rows={2}
          maxLength={300}
        />
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="subtask-add-input">
          Subtasks / Mini-Checklist (Optional)
        </label>

        <div style={{ display: 'flex', gap: '8px', minWidth: 0 }}>
          <input
            id="subtask-add-input"
            type="text"
            className="form-input"
            style={{ flex: 1, minWidth: 0 }}
            placeholder="Add a step (e.g. Warm-up 10 min)"
            value={newSubtask}
            onChange={(e) => setNewSubtask(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddSubtask();
              }
            }}
            maxLength={80}
          />
          <button
            type="button"
            className="btn-secondary"
            onClick={handleAddSubtask}
            aria-label="Add subtask"
            style={{ padding: '0 12px', flexShrink: 0 }}
          >
            <Plus size={16} />
          </button>
        </div>

        {subtasks.length > 0 && (
          <div className="subtasks-editor-list">
            {subtasks.map((sub) => (
              <div key={sub.id} className="subtask-editor-pill">
                <span>{sub.title}</span>
                <button
                  type="button"
                  className="subtask-remove-btn"
                  onClick={() => handleRemoveSubtask(sub.id)}
                  aria-label={`Remove ${sub.title}`}
                >
                  <X size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
