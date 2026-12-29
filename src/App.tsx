import { useEffect, useState } from 'react';
import { Settings, Undo2 } from 'lucide-react';
import { useSessionStore } from './store/useSessionStore';
import { applyTheme, getInitialTheme, type Theme } from './utils/theme';
import { SetupView } from './components/SetupView';
import { LiveView } from './components/LiveView';
import { BoardView } from './components/BoardView';
import { RosterView } from './components/RosterView';
import { ToastBar } from './components/ToastBar';
import { ThemeOrbPicker } from './components/ThemeOrbPicker';
import { SettingsView } from './components/SettingsView';

type Tab = 'live' | 'board' | 'roster';

export default function App() {
  const session = useSessionStore((s) => s.session);
  const swapPlayers = useSessionStore((s) => s.swapPlayers);
  const unpairPlayer = useSessionStore((s) => s.unpairPlayer);
  const undoLast = useSessionStore((s) => s.undoLast);
  const showToast = useSessionStore((s) => s.showToast);

  const [tab, setTab] = useState<Tab>('live');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  if (!session) {
    return <SetupView theme={theme} onSelectTheme={setTheme} />;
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
    <div className="app-shell min-h-[100dvh] text-ink">
      {/* Sticky Hairline Header */}
      <header
        className="app-header safe-top sticky top-0 z-30 border-b border-hairline backdrop-blur-sm"
        style={{ backgroundColor: 'var(--theme-header-bg)' }}
      >
        <div className="app-header-inner mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="app-brand flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink bg-ink font-mono text-[11px] font-semibold tracking-tight text-ink-inv">PQ</div>
            <div className="hidden min-w-0 sm:block"><div className="font-semibold tracking-[-0.04em] text-ink">minimalist<span className="text-team-b-btn">pq</span></div><div className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink-muted">Open-play club</div></div>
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
                    setShowSettings(false);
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
              onClick={() => {
                setShowSettings((open) => !open);
                setSelectedPlayerId(null);
              }}
              aria-label={showSettings ? 'Close settings' : 'Open settings'}
              aria-pressed={showSettings}
              title="Settings"
              className={`stamp-press stamp-press-icon flex h-10 w-10 items-center justify-center border border-hairline transition-colors cursor-pointer ${
                showSettings ? 'bg-ink text-ink-inv' : 'bg-plate text-ink hover:bg-surface-hover'
              }`}
            >
              <Settings className="h-4 w-4" strokeWidth={1.75} />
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
            <ThemeOrbPicker theme={theme} onSelectTheme={setTheme} />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="app-main mx-auto max-w-5xl px-4 pt-6 sm:px-6 sm:pt-8">
        <div key={showSettings ? 'settings' : tab} className="view-enter">
          {showSettings ? <SettingsView /> : null}
          {!showSettings && tab === 'live' && (
            <LiveView
              selectedPlayerId={selectedPlayerId}
              onTapPlayer={handleTapPlayer}
            />
          )}
          {!showSettings && tab === 'board' && <BoardView />}
          {!showSettings && tab === 'roster' && <RosterView />}
        </div>
      </main>

      {/* Floating Swap Bar / Undo Toast */}
      <ToastBar
        selectedPlayer={!showSettings && tab === 'live' ? selectedPlayer : null}
        partnerName={partnerName}
        onCancelSwap={() => setSelectedPlayerId(null)}
        onUnlockSelected={handleUnlockSelected}
      />
    </div>
  );
}
