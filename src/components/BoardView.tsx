import { useMemo, useState } from 'react';
import { Check, Copy, Pencil, X } from 'lucide-react';
import { useSessionStore } from '../store/useSessionStore';
import { formatSummaryText, getWinPct, sortLeaderboard } from '../utils/format';
import type { LeaderboardSort, Match } from '../types';

export function BoardView() {
  const session = useSessionStore((s) => s.session)!;
  const updateSettings = useSessionStore((s) => s.updateSettings);
  const updateMatchResult = useSessionStore((s) => s.updateMatchResult);
  const showToast = useSessionStore((s) => s.showToast);

  const [sortBy, setSortBy] = useState<LeaderboardSort>('wins');
  const [copied, setCopied] = useState(false);
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);
  const [editWinner, setEditWinner] = useState<'A' | 'B'>('A');
  const [editScoreA, setEditScoreA] = useState('');
  const [editScoreB, setEditScoreB] = useState('');
  const [editError, setEditError] = useState('');

  const playersById = useMemo(
    () => new Map(session.players.map((p) => [p.id, p])),
    [session.players]
  );

  const ranked = useMemo(
    () =>
      sortLeaderboard(
        session.players,
        sortBy,
        session.settings.minGamesForLeaderboard
      ),
    [session.players, sortBy, session.settings.minGamesForLeaderboard]
  );

  const completedMatches = useMemo(
    () =>
      session.matches
        .filter((m) => m.status === 'completed')
        .sort((a, b) => (b.endedAt ?? 0) - (a.endedAt ?? 0)),
    [session.matches]
  );

  const handleCopy = async () => {
    const text = formatSummaryText(
      session.players,
      sortBy,
      session.settings.minGamesForLeaderboard,
      completedMatches.length
    );
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      showToast('Copied summary');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Copy failed');
    }
  };

  const startEdit = (m: Match) => {
    setEditingMatchId(m.id);
    setEditWinner(m.winner ?? 'A');
    setEditScoreA(typeof m.scoreA === 'number' ? String(m.scoreA) : '');
    setEditScoreB(typeof m.scoreB === 'number' ? String(m.scoreB) : '');
    setEditError('');
  };

  const saveEdit = () => {
    if (!editingMatchId) return;
    const rawA = editScoreA.trim();
    const rawB = editScoreB.trim();
    const bothEmpty = rawA === '' && rawB === '';
    const validScores =
      /^\\d+$/.test(rawA) &&
      /^\\d+$/.test(rawB) &&
      Number(rawA) <= 99 &&
      Number(rawB) <= 99;

    if (!bothEmpty && !validScores) {
      setEditError('Enter whole-number scores from 0 to 99 for both teams, or clear both.');
      return;
    }

    updateMatchResult(
      editingMatchId,
      editWinner,
      bothEmpty ? undefined : Number(rawA),
      bothEmpty ? undefined : Number(rawB)
    );
    setEditingMatchId(null);
    setEditError('');
  };

  return (
    <div className="space-y-8 pb-24">
      {/* Sort + Copy Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex h-10 items-stretch divide-x divide-hairline border border-hairline bg-plate">
          {(
            [
              { id: 'wins', label: 'Wins' },
              { id: 'winPct', label: 'Win %' },
              { id: 'pointDiff', label: '± Diff' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSortBy(opt.id)}
              className={`inline-flex items-center px-3 font-mono text-[11px] font-medium uppercase tracking-[0.1em] transition-colors duration-100 cursor-pointer ${
                sortBy === opt.id
                  ? 'bg-ink text-ink-inv'
                  : 'text-ink-muted hover:bg-surface-hover hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="stamp-press inline-flex h-10 items-center gap-1.5 bg-team-b-btn px-3.5 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-team-b-btn-ink hover:opacity-90 cursor-pointer"
        >
          {copied ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      {/* Min games threshold for Win % */}
      {sortBy === 'winPct' && (
        <div className="flex items-center justify-between border border-hairline bg-plate px-3.5 py-2.5">
          <span className="font-mono-label text-ink-muted">Min games</span>
          <div className="flex items-stretch divide-x divide-hairline border border-hairline">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => updateSettings({ minGamesForLeaderboard: n })}
                className={`h-8 w-8 font-mono text-xs font-medium tabular-nums transition-colors duration-100 cursor-pointer ${
                  session.settings.minGamesForLeaderboard === n
                    ? 'bg-ink text-ink-inv'
                    : 'bg-plate text-ink-muted hover:text-ink'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Leaderboard Plate */}
      <section className="reg-plate overflow-hidden border border-hairline bg-plate">
        <div className="flex items-center justify-between border-b border-ink bg-ink px-4 py-3 text-ink-inv">
          <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.14em]">
            Leaderboard
          </h2>
          <span className="font-mono text-[11px] tabular-nums opacity-80">
            {completedMatches.length} {completedMatches.length === 1 ? 'match' : 'matches'}
          </span>
        </div>

        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-hairline bg-surface-sub font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-ink-muted">
              <th className="py-2.5 pl-4 pr-2">#</th>
              <th className="py-2.5 pr-2">Player</th>
              <th className="py-2.5 px-2 text-center">W-L</th>
              <th className="py-2.5 px-2 text-center">G</th>
              <th className="py-2.5 px-2 text-right">%</th>
              <th className="py-2.5 pl-2 pr-4 text-right">±</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline-soft text-sm">
            {ranked.map((p, idx) => {
              const pct = Math.round(getWinPct(p));
              const unqual =
                sortBy === 'winPct' && p.gamesPlayed < session.settings.minGamesForLeaderboard;
              const diffLabel = p.pointDiff > 0 ? `+${p.pointDiff}` : `${p.pointDiff}`;
              return (
                <tr key={p.id} className={unqual ? 'opacity-45' : ''}>
                  <td className="py-2.5 pl-4 pr-2 font-mono text-xs font-medium tabular-nums text-ink-muted">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 pr-2 font-medium text-ink">
                    {p.name}
                    {p.status === 'left' && (
                      <span className="ml-1.5 border border-hairline bg-paper px-1 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-ink-muted">
                        Left
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono text-xs font-semibold tabular-nums text-ink">
                    {p.wins}-{p.losses}
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono text-xs tabular-nums text-ink-muted">
                    {p.gamesPlayed}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono text-xs font-medium tabular-nums text-ink">
                    {pct}%
                  </td>
                  <td
                    className={`py-2.5 pl-2 pr-4 text-right font-mono text-xs font-semibold tabular-nums ${
                      p.pointDiff > 0
                        ? 'text-seal-ink'
                        : p.pointDiff < 0
                          ? 'text-crit-ink'
                          : 'text-ink-muted'
                    }`}
                  >
                    {p.pointDiff === 0 ? '—' : diffLabel}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Match History */}
      {completedMatches.length > 0 && (
        <section>
          <div className="mb-3 border-b border-ink pb-2">
            <h2 className="font-mono-label text-ink">
              History · {completedMatches.length}
            </h2>
          </div>

          <div className="divide-y divide-hairline-soft border border-hairline bg-plate">
            {completedMatches.map((m) => {
              const nameOf = (id: string) => playersById.get(id)?.name ?? '?';
              const isEditing = editingMatchId === m.id;
              const hasScore = typeof m.scoreA === 'number' && typeof m.scoreB === 'number';

              return (
                <div key={m.id} className="px-3.5 py-3">
                  {isEditing ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-stretch divide-x divide-hairline border border-hairline">
                          <button
                            type="button"
                            onClick={() => setEditWinner('A')}
                            className={`px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] cursor-pointer ${
                              editWinner === 'A'
                                ? 'bg-ink text-ink-inv'
                                : 'bg-plate text-ink-muted'
                            }`}
                          >
                            A Won
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditWinner('B')}
                            className={`px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] cursor-pointer ${
                              editWinner === 'B'
                                ? 'bg-team-b-btn text-team-b-btn-ink'
                                : 'bg-plate text-ink-muted'
                            }`}
                          >
                            B Won
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            inputMode="numeric"
                            placeholder="A"
                            min={0}
                            max={99}
                            step={1}
                            value={editScoreA}
                            onChange={(e) => {
                              setEditScoreA(e.target.value);
                              setEditError('');
                            }}
                            className="h-8 w-12 border border-hairline bg-plate text-center font-mono text-xs font-semibold tabular-nums text-ink"
                          />
                          <span className="font-mono text-xs text-ink-muted">–</span>
                          <input
                            type="number"
                            inputMode="numeric"
                            placeholder="B"
                            min={0}
                            max={99}
                            step={1}
                            value={editScoreB}
                            onChange={(e) => {
                              setEditScoreB(e.target.value);
                              setEditError('');
                            }}
                            className="h-8 w-12 border border-seal-border bg-plate text-center font-mono text-xs font-semibold tabular-nums text-seal-ink"
                          />
                        </div>
                      </div>

                      {editError && (
                        <p role="alert" className="text-[11px] font-medium text-crit-ink">
                          {editError}
                        </p>
                      )}
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingMatchId(null)}
                          className="inline-flex h-8 items-center gap-1 border border-hairline bg-plate px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-ink-muted cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={saveEdit}
                          className="inline-flex h-8 items-center gap-1 bg-ink px-3 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-ink-inv cursor-pointer"
                        >
                          <Check className="h-3 w-3" />
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1 text-[13px]">
                        <div className="flex items-center gap-1.5 truncate">
                          <span
                            className={`truncate ${
                              m.winner === 'A'
                                ? 'font-semibold text-ink'
                                : 'text-ink-muted'
                            }`}
                          >
                            {nameOf(m.teamA[0])} &amp; {nameOf(m.teamA[1])}
                          </span>
                          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-muted">
                            vs
                          </span>
                          <span
                            className={`truncate ${
                              m.winner === 'B'
                                ? 'font-semibold text-seal-ink'
                                : 'text-ink-muted'
                            }`}
                          >
                            {nameOf(m.teamB[0])} &amp; {nameOf(m.teamB[1])}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
                          <span>{m.courtId ? `Court ${m.courtId}` : 'Match'}</span>
                          {hasScore && (
                            <span className="tabular-nums font-semibold text-ink">
                              {m.scoreA}–{m.scoreB}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => startEdit(m)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center border border-hairline-soft bg-paper text-ink-muted transition-colors duration-100 hover:border-ink hover:text-ink cursor-pointer"
                        aria-label="Edit match"
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
