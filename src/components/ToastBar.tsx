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
        <div className="toast-enter flex items-center justify-between gap-2 border border-[#16181A] bg-[#16181A] px-3.5 py-2.5 text-[#FCFCFB]">
          <div className="flex min-w-0 items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 shrink-0 text-[#DCDDF3]" strokeWidth={1.75} />
            <div className="min-w-0 truncate text-sm font-medium">
              {selectedPlayer.name}
              {partnerName ? (
                <span className="ml-1.5 font-mono text-xs text-[#DCDDF3]">+ {partnerName}</span>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {selectedPlayer.partnerId && (
              <button
                type="button"
                onClick={onUnlockSelected}
                className="inline-flex h-8 items-center gap-1 border border-[#9DA2CF] bg-[#DCDDF3] px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#1E2356] cursor-pointer"
              >
                <Unlink className="h-3 w-3" strokeWidth={1.75} />
                Unlock
              </button>
            )}
            <button
              type="button"
              onClick={onCancelSwap}
              className="flex h-8 w-8 items-center justify-center border border-[#FCFCFB]/30 text-[#FCFCFB] hover:bg-[#FCFCFB]/15 cursor-pointer"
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
      <div className="toast-enter pointer-events-auto flex items-center justify-between gap-3 border border-[#16181A] bg-[#16181A] px-4 py-3 text-[#FCFCFB]">
        <span className="truncate text-sm font-medium">{toast.text}</span>
        {toast.canUndo && (
          <button
            type="button"
            onClick={undoLast}
            className="inline-flex shrink-0 items-center gap-1.5 bg-[#DCDDF3] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#1E2356] transition-colors duration-100 hover:bg-[#FCFCFB] cursor-pointer"
          >
            <Undo2 className="h-3.5 w-3.5" strokeWidth={2} />
            Undo
          </button>
        )}
      </div>
    </div>
  );
}
