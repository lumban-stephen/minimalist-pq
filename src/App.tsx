import { useEffect, useState } from 'react';
import { Moon, Sun, Undo2 } from 'lucide-react';
import { useSessionStore } from './store/useSessionStore';
import { applyTheme, getInitialTheme, type Theme } from './utils/theme';
import { SetupView } from './components/SetupView';
import { LiveView } from './components/LiveView';
import { BoardView } from './components/BoardView';
import { RosterView } from './components/RosterView';
import { ToastBar } from './components/ToastBar';

type Tab = 'live' | 'board' | 'roster';

export default function App() {
  const session = useSessionStore((s) => s.session);
  const swapPlayers = useSessionStore((s) => s.swapPlayers);
  const unpairPlayer = useSessionStore((s) => s.unpairPlayer);
  const undoLast = useSessionStore((s) => s.undoLast);
  const showToast = useSessionStore((s) => s.showToast);

  const [tab, setTab] = useState<Tab>('live');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  if (!session) {
    return <SetupView theme={theme} onToggleTheme={toggleTheme} />;
  }

  const playersById = new Map(session.players.map((p) => [p.id, p]));
  const selectedPlayer = selectedPlayerId ? playersById.get(selectedPlayerId) ?? null : null;
  const partnerName = selectedPlayer?.partnerId
    ? playersById.get(selectedPlayer.partnerId)?.name
    : undefined;

  const handleTapPlayer = (playerId: string) => {
    if (!selectedPlayerId) {
      setSelectedPlayerId(playerId);
      return;
    }
    if (selectedPlayerId === playerId) {
      setSelectedPlayerId(null);
      return;
    }
    const res = swapPlayers(selectedPlayerId, playerId, false);
    if (!res.ok && res.reason) {
      showToast(res.reason);
      return;
    }
    setSelectedPlayerId(null);
  };

  const handleUnlockSelected = () => {
    if (!selectedPlayerId) return;
    unpairPlayer(selectedPlayerId);
  };

  const canUndo = session.undoStack.length > 0;

  return (
    <div className="min-h-[100dvh] text-ink">
      {/* Sticky Hairline Header */}
      <header
        className="safe-top sticky top-0 z-30 border-b border-hairline backdrop-blur-sm"
        style={{ backgroundColor: 'var(--theme-header-bg)' }}
      >
        <div className="mx-auto flex h-16 max-w-lg items-center justify-between gap-2 px-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink bg-plate font-mono text-[11px] font-semibold tracking-tight text-ink">
            PQ
          </div>

          <nav
            className="flex h-10 items-stretch divide-x divide-hairline border border-hairline bg-plate"
            aria-label="Main navigation"
          >
            {(
              [
                { id: 'live', label: 'Live' },
                { id: 'board', label: 'Board' },
                { id: 'roster', label: 'Roster' },
              ] as const
            ).map(({ id, label }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setTab(id);
                    setSelectedPlayerId(null);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`relative inline-flex items-center px-3 font-mono text-[11px] font-medium uppercase tracking-[0.1em] transition-colors duration-100 cursor-pointer ${
                    active
                      ? 'bg-ink text-ink-inv'
                      : 'text-ink-muted hover:bg-surface-hover hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="stamp-press stamp-press-icon flex h-10 w-10 items-center justify-center border border-hairline bg-plate text-ink hover:bg-ink hover:text-ink-inv cursor-pointer"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>
            <button
              type="button"
              disabled={!canUndo}
              onClick={undoLast}
              className="stamp-press stamp-press-icon flex h-10 w-10 items-center justify-center border border-hairline bg-plate text-ink hover:bg-ink hover:text-ink-inv disabled:opacity-30 disabled:hover:bg-plate disabled:hover:text-ink cursor-pointer"
              title="Undo"
              aria-label="Undo last action"
            >
              <Undo2 className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-lg px-4 pt-5">
        <div key={tab} className="view-enter">
          {tab === 'live' && (
            <LiveView
              selectedPlayerId={selectedPlayerId}
              onTapPlayer={handleTapPlayer}
            />
          )}
          {tab === 'board' && <BoardView />}
          {tab === 'roster' && <RosterView />}
        </div>
      </main>

      {/* Floating Swap Bar / Undo Toast */}
      <ToastBar
        selectedPlayer={tab === 'live' ? selectedPlayer : null}
        partnerName={partnerName}
        onCancelSwap={() => setSelectedPlayerId(null)}
        onUnlockSelected={handleUnlockSelected}
      />
    </div>
  );
}
