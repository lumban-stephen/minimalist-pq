import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Download, Link2, Minus, Moon, Plus, Sun } from 'lucide-react';
import { parsePlayerList, tryImportReclubUrl } from '../utils/parser';
import { useSessionStore } from '../store/useSessionStore';
import type { Theme } from '../utils/theme';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface SetupViewProps {
  theme: Theme;
  onToggleTheme: () => void;
}

const DEMO_PLAYERS = [
  '1. Marco',
  '2. Chloe',
  '3. Kenji',
  '4. Bea',
  '5. Rafael',
  '6. Nina',
  '7. Miguel',
  '8. Tessa',
  '9. Enzo',
  '10. Sam',
  '11. Gabe',
  '12. Lara',
].join('\n');

export function SetupView({ theme, onToggleTheme }: SetupViewProps) {
  const startSession = useSessionStore((s) => s.startSession);
  const [rawText, setRawText] = useState('');
  const [courtCount, setCourtCount] = useState(2);
  const [recordScores, setRecordScores] = useState(true);
  const [showReclub, setShowReclub] = useState(false);
  const [reclubUrl, setReclubUrl] = useState('');
  const [reclubLoading, setReclubLoading] = useState(false);
  const [reclubError, setReclubError] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') setInstallPrompt(null);
  };

  const parsedNames = useMemo(() => parsePlayerList(rawText), [rawText]);
  const canStart = parsedNames.length >= 4;

  const handleReclubFetch = async () => {
    setReclubError(null);
    setReclubLoading(true);
    const result = await tryImportReclubUrl(reclubUrl);
    setReclubLoading(false);
    if (result.names.length > 0) {
      setRawText((prev) =>
        prev.trim() ? `${prev.trim()}\n${result.names.join('\n')}` : result.names.join('\n')
      );
      setShowReclub(false);
      setReclubUrl('');
    } else {
      setReclubError(result.error ?? 'Paste names below.');
    }
  };

  const handleStart = () => {
    if (!canStart) return;
    startSession(parsedNames, courtCount, { recordScores });
  };

  return (
    <div className="view-enter safe-top safe-bottom mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col justify-between px-4 pb-8 pt-8 sm:justify-center sm:gap-8">
      <div>
        {/* Editorial Brand Masthead */}
        <header className="relative mb-8 border-b border-hairline pb-6">
          <div className="dot-matrix pointer-events-none absolute bottom-5 right-0 h-12 w-24 opacity-60" aria-hidden="true" />
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink bg-plate font-mono text-xs font-semibold tracking-tight text-ink">
              PQ
            </div>
            <div className="flex items-center gap-2">
              {installPrompt && (
                <button
                  type="button"
                  onClick={handleInstall}
                  className="stamp-press inline-flex h-9 items-center gap-1.5 border border-hairline bg-plate px-3 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-ink hover:border-ink cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Install
                </button>
              )}
              <button
                type="button"
                onClick={onToggleTheme}
                className="stamp-press stamp-press-icon flex h-9 w-9 items-center justify-center border border-hairline bg-plate text-ink hover:border-ink cursor-pointer"
                title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {theme === 'dark' ? (
                  <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
                ) : (
                  <Moon className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
              </button>
              <button
                type="button"
                onClick={() => setRawText(DEMO_PLAYERS)}
                className="stamp-press inline-flex h-9 items-center gap-1.5 border border-ink bg-plate px-3 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-ink hover:bg-ink hover:text-ink-inv cursor-pointer"
              >
                Demo 12
              </button>
            </div>
          </div>

          <div className="relative mt-5">
            <h1 className="text-[40px] font-normal leading-[1.02] tracking-[-0.03em] text-ink">
              MinimalistPQ
            </h1>
            <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
              Open-Play Queue
            </p>
          </div>
        </header>

        {/* Player Sheet Plate */}
        <div className="reg-plate border border-hairline bg-plate">
          <div className="flex items-center justify-between border-b border-hairline-soft px-4 py-3">
            <label htmlFor="player-input" className="font-mono-label text-ink">
              Players
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowReclub((v) => !v)}
                className={`inline-flex h-8 items-center gap-1.5 border px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] transition-colors duration-100 cursor-pointer ${
                  showReclub
                    ? 'border-ink bg-ink text-ink-inv'
                    : 'border-hairline bg-paper text-ink hover:border-ink'
                }`}
              >
                <Link2 className="h-3 w-3" strokeWidth={1.75} />
                Reclub
              </button>
              <span
                className={`inline-flex h-8 min-w-[32px] items-center justify-center border px-2 font-mono text-[11px] font-semibold tabular-nums ${
                  canStart
                    ? 'border-seal-border bg-seal text-seal-ink'
                    : 'border-hairline bg-paper text-ink-muted'
                }`}
              >
                {parsedNames.length}
              </span>
            </div>
          </div>

          <div className="drawer" data-open={showReclub}>
            <div className="drawer-inner">
              <div className="border-b border-hairline-soft bg-paper p-3">
                <div className="flex gap-2">
                  <input
                    type="url"
                    aria-label="Reclub event URL"
                    value={reclubUrl}
                    onChange={(e) => setReclubUrl(e.target.value)}
                    placeholder="https://reclub.co/m/..."
                    className="min-w-0 flex-1 border border-hairline bg-plate px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-ink"
                  />
                  <button
                    type="button"
                    disabled={reclubLoading || !reclubUrl.trim()}
                    onClick={handleReclubFetch}
                    className="stamp-press shrink-0 bg-ink px-3.5 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-ink-inv disabled:opacity-40 cursor-pointer"
                  >
                    {reclubLoading ? '...' : 'Fetch'}
                  </button>
                </div>
                {reclubError && (
                  <p className="mt-2 font-mono text-[11px] text-warn-ink">{reclubError}</p>
                )}
              </div>
            </div>
          </div>

          <div className="p-3">
            <textarea
              id="player-input"
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              rows={7}
              placeholder={'1. Juan\n2. Maria\n3. Pedro\n4. Ana'}
              className="w-full resize-none border border-hairline-soft bg-surface-input px-3 py-2.5 text-[15px] font-normal leading-relaxed text-ink placeholder:text-ink-muted/70 focus:border-ink focus:bg-plate"
            />

            {/* Parsed Name Strip */}
            {parsedNames.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1 border-t border-hairline-soft pt-3">
                {parsedNames.slice(0, 16).map((name) => (
                  <span
                    key={name}
                    className="border border-hairline-soft bg-paper px-2 py-0.5 text-xs font-medium text-ink"
                  >
                    {name}
                  </span>
                ))}
                {parsedNames.length > 16 && (
                  <span className="border border-hairline-soft bg-paper px-2 py-0.5 font-mono text-[11px] text-ink-muted">
                    +{parsedNames.length - 16}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Courts Row */}
          <div className="flex items-center justify-between border-t border-hairline bg-surface-sub px-4 py-3">
            <span className="font-mono-label text-ink">Courts</span>
            <div className="flex items-stretch divide-x divide-hairline border border-hairline bg-plate">
              <button
                type="button"
                onClick={() => setCourtCount((c) => Math.max(1, c - 1))}
                className="flex h-10 w-10 items-center justify-center text-ink transition-colors duration-100 hover:bg-ink hover:text-ink-inv cursor-pointer"
                aria-label="Decrease courts"
              >
                <Minus className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <span className="flex h-10 w-12 items-center justify-center font-mono text-base font-semibold tabular-nums text-ink">
                {courtCount}
              </span>
              <button
                type="button"
                onClick={() => setCourtCount((c) => Math.min(12, c + 1))}
                className="flex h-10 w-10 items-center justify-center text-ink transition-colors duration-100 hover:bg-ink hover:text-ink-inv cursor-pointer"
                aria-label="Increase courts"
              >
                <Plus className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          {/* Record Scores Toggle */}
          <button
            type="button"
            onClick={() => setRecordScores((v) => !v)}
            className="flex w-full items-center justify-between border-t border-hairline-soft bg-surface-sub px-4 py-3 text-left cursor-pointer"
          >
            <span className="font-mono-label text-ink">Record scores</span>
            <span
              className={`inline-flex h-7 min-w-[48px] items-center justify-center border font-mono text-[10px] font-medium uppercase tracking-[0.1em] transition-colors duration-100 ${
                recordScores
                  ? 'border-ink bg-ink text-ink-inv'
                  : 'border-hairline bg-plate text-ink-muted'
              }`}
            >
              {recordScores ? 'On' : 'Off'}
            </span>
          </button>
        </div>
      </div>

      {/* Primary Action */}
      <button
        type="button"
        disabled={!canStart}
        onClick={handleStart}
        className={`stamp-press mt-6 flex h-14 w-full items-center justify-between px-5 font-mono text-xs font-medium uppercase tracking-[0.14em] sm:mt-0 ${
          canStart
            ? 'bg-ink text-ink-inv hover:opacity-90 cursor-pointer'
            : 'border border-hairline bg-surface-disabled text-ink-muted cursor-not-allowed'
        }`}
      >
        <span>{canStart ? `Start Session (${parsedNames.length})` : 'Need 4+ Players'}</span>
        <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
      </button>
    </div>
  );
}
