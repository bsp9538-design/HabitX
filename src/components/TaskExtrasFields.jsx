import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';

export default function TaskExtrasFields({
  notes,
  onChangeNotes,
  subtasks,
  onChangeSubtasks,
}) {
  const [newSubtask, setNewSubtask] = useState('');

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

  return (
    <>
      <div className="form-group">
        <label className="form-label" htmlFor="task-notes-input">
          Notes (Optional)
        </label>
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

        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            id="subtask-add-input"
            type="text"
            className="form-input"
            style={{ flex: 1 }}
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
            style={{ padding: '0 12px' }}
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
