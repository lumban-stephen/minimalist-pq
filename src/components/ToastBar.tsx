import { useEffect } from 'react';
import { ArrowLeftRight, Undo2, Unlink, X } from 'lucide-react';
import { useSessionStore } from '../store/useSessionStore';
import type { Player } from '../types';

interface ToastBarProps {
  selectedPlayer: Player | null;
  partnerName?: string;
  onCancelSwap: () => void;
  onUnlockSelected: () => void;
}

export function ToastBar({
  selectedPlayer,
  partnerName,
  onCancelSwap,
  onUnlockSelected,
}: ToastBarProps) {
  const toast = useSessionStore((s) => s.toast);
  const clearToast = useSessionStore((s) => s.clearToast);
  const undoLast = useSessionStore((s) => s.undoLast);

  useEffect(() => {
    if (!toast) return;
    const ms = toast.canUndo ? 7000 : 3000;
    const t = window.setTimeout(clearToast, ms);
    return () => window.clearTimeout(t);
  }, [toast, clearToast]);

  // Swap selection bar takes priority when actively swapping
  if (selectedPlayer) {
    return (
      <div className="safe-bottom fixed inset-x-0 bottom-0 z-40 mx-auto max-w-lg px-4">
        <div className="toast-enter flex items-center justify-between gap-2 border border-ink bg-ink px-3.5 py-2.5 text-ink-inv">
          <div className="flex min-w-0 items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 shrink-0 text-seal-border" strokeWidth={1.75} />
            <div className="min-w-0 truncate text-sm font-medium">
              {selectedPlayer.name}
              {partnerName ? (
                <span className="ml-1.5 font-mono text-xs opacity-80">+ {partnerName}</span>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {selectedPlayer.partnerId && (
              <button
                type="button"
                onClick={onUnlockSelected}
                className="inline-flex h-8 items-center gap-1 border border-seal-border bg-seal px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-seal-ink cursor-pointer"
              >
                <Unlink className="h-3 w-3" strokeWidth={1.75} />
                Unlock
              </button>
            )}
            <button
              type="button"
              onClick={onCancelSwap}
              className="flex h-8 w-8 items-center justify-center border border-ink-inv/30 text-ink-inv hover:bg-ink-inv/15 cursor-pointer"
              aria-label="Cancel swap"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!toast) return null;

  return (
    <div className="safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-lg px-4">
      <div className="toast-enter pointer-events-auto flex items-center justify-between gap-3 border border-ink bg-ink px-4 py-3 text-ink-inv">
        <span className="truncate text-sm font-medium">{toast.text}</span>
        {toast.canUndo && (
          <button
            type="button"
            onClick={undoLast}
            className="inline-flex shrink-0 items-center gap-1.5 bg-seal px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-seal-ink transition-opacity duration-100 hover:opacity-90 cursor-pointer"
          >
            <Undo2 className="h-3.5 w-3.5" strokeWidth={2} />
            Undo
          </button>
        )}
      </div>
    </div>
  );
}
