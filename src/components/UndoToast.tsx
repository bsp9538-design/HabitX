import { RotateCcw } from 'lucide-react';
import type { UndoToastState } from '../types/habitx.ts';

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
      className="modal-animate fixed bottom-20 left-1/2 z-50 flex w-[calc(100%-32px)] max-w-sm -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 md:bottom-6 md:left-auto md:right-6 md:translate-x-0"
      style={{
        backgroundColor: 'var(--text-primary)',
        borderColor: 'var(--border-subtle)',
        color: 'var(--bg-canvas)',
        boxShadow: 'var(--shadow-floating)',
      }}
    >
      <span className="truncate text-xs font-semibold">{toast.message}</span>
      <button
        type="button"
        onClick={onUndo}
        className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-white transition-opacity hover:opacity-90 cursor-pointer"
        style={{ backgroundColor: 'var(--accent-primary)' }}
      >
        <RotateCcw size={11} />
        <span>Undo</span>
      </button>
    </div>
  );
}
