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
  };

  const saveEdit = () => {
    if (!editingMatchId) return;
    const sA = editScoreA.trim() !== '' ? Number(editScoreA) : undefined;
    const sB = editScoreB.trim() !== '' ? Number(editScoreB) : undefined;
    const valid =
      sA !== undefined && sB !== undefined && Number.isFinite(sA) && Number.isFinite(sB);
    updateMatchResult(
      editingMatchId,
      editWinner,
      valid ? sA : undefined,
      valid ? sB : undefined
    );
    setEditingMatchId(null);
  };

  return (
    <div className="space-y-8 pb-24">
      {/* Sort + Copy Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex h-10 items-stretch divide-x divide-[#C9C7C4] border border-[#C9C7C4] bg-[#FCFCFB]">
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
                  ? 'bg-[#16181A] text-[#FCFCFB]'
                  : 'text-[#4F5256] hover:bg-[#ECEBED] hover:text-[#16181A]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="stamp-press inline-flex h-10 items-center gap-1.5 bg-[#1E2356] px-3.5 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[#FCFCFB] hover:bg-[#16181A] cursor-pointer"
        >
          {copied ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      {/* Min games threshold for Win % */}
      {sortBy === 'winPct' && (
        <div className="flex items-center justify-between border border-[#C9C7C4] bg-[#FCFCFB] px-3.5 py-2.5">
          <span className="font-mono-label text-[#4F5256]">Min games</span>
          <div className="flex items-stretch divide-x divide-[#C9C7C4] border border-[#C9C7C4]">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => updateSettings({ minGamesForLeaderboard: n })}
                className={`h-8 w-8 font-mono text-xs font-medium tabular-nums transition-colors duration-100 cursor-pointer ${
                  session.settings.minGamesForLeaderboard === n
                    ? 'bg-[#16181A] text-[#FCFCFB]'
                    : 'bg-[#FCFCFB] text-[#4F5256] hover:text-[#16181A]'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Leaderboard Plate */}
      <section className="reg-plate overflow-hidden border border-[#C9C7C4] bg-[#FCFCFB]">
        <div className="flex items-center justify-between border-b border-[#16181A] bg-[#16181A] px-4 py-3 text-[#FCFCFB]">
          <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.14em]">
            Leaderboard
          </h2>
          <span className="font-mono text-[11px] tabular-nums text-[#DCDDF3]">
            {completedMatches.length} {completedMatches.length === 1 ? 'match' : 'matches'}
          </span>
        </div>

        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-[#C9C7C4] bg-[#F8F7F8] font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#4F5256]">
              <th className="py-2.5 pl-4 pr-2">#</th>
              <th className="py-2.5 pr-2">Player</th>
              <th className="py-2.5 px-2 text-center">W-L</th>
              <th className="py-2.5 px-2 text-center">G</th>
              <th className="py-2.5 px-2 text-right">%</th>
              <th className="py-2.5 pl-2 pr-4 text-right">±</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DFDDDA] text-sm">
            {ranked.map((p, idx) => {
              const pct = Math.round(getWinPct(p));
              const unqual =
                sortBy === 'winPct' && p.gamesPlayed < session.settings.minGamesForLeaderboard;
              const diffLabel = p.pointDiff > 0 ? `+${p.pointDiff}` : `${p.pointDiff}`;
              return (
                <tr key={p.id} className={unqual ? 'opacity-45' : ''}>
                  <td className="py-2.5 pl-4 pr-2 font-mono text-xs font-medium tabular-nums text-[#4F5256]">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 pr-2 font-medium text-[#16181A]">
                    {p.name}
                    {p.status === 'left' && (
                      <span className="ml-1.5 border border-[#C9C7C4] bg-[#F5F4F6] px-1 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-[#4F5256]">
                        Left
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono text-xs font-semibold tabular-nums text-[#16181A]">
                    {p.wins}-{p.losses}
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono text-xs tabular-nums text-[#4F5256]">
                    {p.gamesPlayed}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono text-xs font-medium tabular-nums text-[#16181A]">
                    {pct}%
                  </td>
                  <td
                    className={`py-2.5 pl-2 pr-4 text-right font-mono text-xs font-semibold tabular-nums ${
                      p.pointDiff > 0
                        ? 'text-[#1E2356]'
                        : p.pointDiff < 0
                          ? 'text-[#8C1D1D]'
                          : 'text-[#4F5256]'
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
          <div className="mb-3 border-b border-[#16181A] pb-2">
            <h2 className="font-mono-label text-[#16181A]">
              History · {completedMatches.length}
            </h2>
          </div>

          <div className="divide-y divide-[#DFDDDA] border border-[#C9C7C4] bg-[#FCFCFB]">
            {completedMatches.map((m) => {
              const nameOf = (id: string) => playersById.get(id)?.name ?? '?';
              const isEditing = editingMatchId === m.id;
              const hasScore = typeof m.scoreA === 'number' && typeof m.scoreB === 'number';

              return (
                <div key={m.id} className="px-3.5 py-3">
                  {isEditing ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-stretch divide-x divide-[#C9C7C4] border border-[#C9C7C4]">
                          <button
                            type="button"
                            onClick={() => setEditWinner('A')}
                            className={`px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] cursor-pointer ${
                              editWinner === 'A'
                                ? 'bg-[#16181A] text-[#FCFCFB]'
                                : 'bg-[#FCFCFB] text-[#4F5256]'
                            }`}
                          >
                            A Won
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditWinner('B')}
                            className={`px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] cursor-pointer ${
                              editWinner === 'B'
                                ? 'bg-[#1E2356] text-[#FCFCFB]'
                                : 'bg-[#FCFCFB] text-[#4F5256]'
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
                            value={editScoreA}
                            onChange={(e) => setEditScoreA(e.target.value)}
                            className="h-8 w-12 border border-[#C9C7C4] bg-[#FCFCFB] text-center font-mono text-xs font-semibold tabular-nums"
                          />
                          <span className="font-mono text-xs text-[#4F5256]">–</span>
                          <input
                            type="number"
                            inputMode="numeric"
                            placeholder="B"
                            value={editScoreB}
                            onChange={(e) => setEditScoreB(e.target.value)}
                            className="h-8 w-12 border border-[#9DA2CF] bg-[#FCFCFB] text-center font-mono text-xs font-semibold tabular-nums text-[#1E2356]"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingMatchId(null)}
                          className="inline-flex h-8 items-center gap-1 border border-[#C9C7C4] bg-[#FCFCFB] px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[#4F5256] cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={saveEdit}
                          className="inline-flex h-8 items-center gap-1 bg-[#16181A] px-3 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[#FCFCFB] cursor-pointer"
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
                                ? 'font-semibold text-[#16181A]'
                                : 'text-[#4F5256]'
                            }`}
                          >
                            {nameOf(m.teamA[0])} &amp; {nameOf(m.teamA[1])}
                          </span>
                          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#4F5256]">
                            vs
                          </span>
                          <span
                            className={`truncate ${
                              m.winner === 'B'
                                ? 'font-semibold text-[#1E2356]'
                                : 'text-[#4F5256]'
                            }`}
                          >
                            {nameOf(m.teamB[0])} &amp; {nameOf(m.teamB[1])}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[#4F5256]">
                          <span>{m.courtId ? `Court ${m.courtId}` : 'Match'}</span>
                          {hasScore && (
                            <span className="tabular-nums font-semibold text-[#16181A]">
                              {m.scoreA}–{m.scoreB}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => startEdit(m)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#DFDDDA] bg-[#F5F4F6] text-[#4F5256] transition-colors duration-100 hover:border-[#16181A] hover:text-[#16181A] cursor-pointer"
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
