import { RotateCcw } from 'lucide-react';
import type { UndoToastState } from '../types/habitx';

interface UndoToastProps {
  toast: UndoToastState | null;
  onUndo: () => void;
}

export function UndoToast({ toast, onUndo }: UndoToastProps) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bento-surface sheet-enter fixed bottom-[84px] left-1/2 z-50 flex w-[calc(100%-32px)] max-w-[396px] -translate-x-1/2 items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5"
      style={{
        backgroundColor: 'var(--bg-card-elevated)',
        boxShadow: 'var(--card-inner-shadow), var(--card-drop-shadow)',
      }}
    >
      <span className="truncate text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
        {toast.message}
      </span>
      <button
        type="button"
        onClick={onUndo}
        className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition-all duration-200 active:scale-[0.98] cursor-pointer"
        style={{
          backgroundColor: 'var(--accent-primary)',
          color: 'var(--accent-contrast)',
        }}
      >
        <RotateCcw size={11} strokeWidth={2.5} />
        <span>Undo</span>
      </button>
    </div>
  );
}
