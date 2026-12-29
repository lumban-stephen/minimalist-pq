import { useMemo, useState } from 'react';
import { Check, Copy, Download, Pencil, X } from 'lucide-react';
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

  const handleDownloadImage = () => {
    const escapeXml = (value: string) => {
      const replacements: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&apos;',
      };
      return value.replace(/[&<>"']/g, (char) => replacements[char] ?? char);
    };
    const width = 960;
    const rowHeight = 54;
    const height = 190 + ranked.length * rowHeight;
    const rows = ranked.map((p, index) => {
      const y = 188 + index * rowHeight;
      const pct = Math.round(getWinPct(p));
      const diff = p.pointDiff > 0 ? `+${p.pointDiff}` : String(p.pointDiff);
      return `
        <line x1="40" y1="${y + 28}" x2="920" y2="${y + 28}" stroke="#d8d2c7"/>
        <text x="48" y="${y}" font-size="20" fill="#777267">${index + 1}</text>
        <text x="100" y="${y}" font-size="22" font-weight="600" fill="#20231f">${escapeXml(p.name)}</text>
        <text x="590" y="${y}" text-anchor="middle" font-size="20" fill="#20231f">${p.wins}-${p.losses}</text>
        <text x="710" y="${y}" text-anchor="middle" font-size="20" fill="#20231f">${p.gamesPlayed}</text>
        <text x="810" y="${y}" text-anchor="middle" font-size="20" fill="#20231f">${pct}%</text>
        <text x="900" y="${y}" text-anchor="end" font-size="20" font-weight="600" fill="#426e58">${diff}</text>`;
    }).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <rect width="100%" height="100%" fill="#f3f0e8"/>
      <rect x="0" y="0" width="${width}" height="112" fill="#20231f"/>
      <text x="44" y="48" font-family="Arial,sans-serif" font-size="18" letter-spacing="4" fill="#d8d2c7">MINIMALISTPQ · OPEN-PLAY</text>
      <text x="44" y="88" font-family="Arial,sans-serif" font-size="34" font-weight="700" fill="#ffffff">LEADERBOARD</text>
      <text x="916" y="88" text-anchor="end" font-family="Arial,sans-serif" font-size="18" fill="#d8d2c7">${completedMatches.length} MATCHES</text>
      <g font-family="Arial,sans-serif">
        <text x="48" y="154" font-size="15" letter-spacing="2" fill="#777267"># · PLAYER</text>
        <text x="590" y="154" text-anchor="middle" font-size="15" letter-spacing="2" fill="#777267">W-L</text>
        <text x="710" y="154" text-anchor="middle" font-size="15" letter-spacing="2" fill="#777267">GAMES</text>
        <text x="810" y="154" text-anchor="middle" font-size="15" letter-spacing="2" fill="#777267">WIN %</text>
        <text x="900" y="154" text-anchor="end" font-size="15" letter-spacing="2" fill="#777267">± DIFF</text>
        ${rows}
      </g>
      <text x="44" y="${height - 20}" font-family="Arial,sans-serif" font-size="12" fill="#8a857a">Generated from MinimalistPQ</text>
    </svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) {
        URL.revokeObjectURL(url);
        showToast('Image export failed');
        return;
      }
      context.drawImage(image, 0, 0);
      canvas.toBlob((png) => {
        URL.revokeObjectURL(url);
        if (!png) {
          showToast('Image export failed');
          return;
        }
        const pngUrl = URL.createObjectURL(png);
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = 'minimalistpq-leaderboard.png';
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
        showToast('Leaderboard PNG downloaded');
      }, 'image/png');
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      showToast('Image export failed');
    };
    image.src = url;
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
      /^\d+$/.test(rawA) &&
      /^\d+$/.test(rawB) &&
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

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleDownloadImage}
            className="stamp-press inline-flex h-10 w-10 items-center justify-center border border-hairline bg-plate text-ink hover:border-ink cursor-pointer"
            title="Download leaderboard image"
            aria-label="Download leaderboard image"
          >
            <Download className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="stamp-press inline-flex h-10 items-center gap-1.5 bg-team-b-btn px-3.5 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-team-b-btn-ink hover:opacity-90 cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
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

      {/* Optional performance charts */}
      {(session.settings.showLeaderboardCharts ?? false) && ranked.length > 0 && (
        <section className="space-y-4 border border-hairline bg-plate p-3.5">
          <div className="flex items-center justify-between border-b border-hairline-soft pb-2">
            <h2 className="font-mono-label text-ink">Performance charts</h2>
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">Top 8</span>
          </div>
          {([
            { label: 'Wins', value: (p: typeof ranked[number]) => p.wins, color: 'bg-ink' },
            { label: 'Win rate', value: (p: typeof ranked[number]) => getWinPct(p), color: 'bg-seal' },
          ]).map((metric) => {
            const top = ranked.slice(0, 8);
            const max = Math.max(1, ...top.map(metric.value));
            return (
              <div key={metric.label} className="space-y-2">
                <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">{metric.label}</h3>
                {top.map((p) => {
                  const value = metric.value(p);
                  const pct = metric.label === 'Win rate' ? Math.round(value) : value;
                  return (
                    <div key={p.id} className="grid grid-cols-[minmax(0,5.5rem)_1fr_2.5rem] items-center gap-2">
                      <span className="truncate text-xs font-medium text-ink">{p.name}</span>
                      <div className="h-2.5 overflow-hidden bg-surface-sub">
                        <div className={`h-full ${metric.color}`} style={{ width: `${Math.max(0, (value / max) * 100)}%` }} />
                      </div>
                      <span className="text-right font-mono text-xs tabular-nums text-ink-muted">{metric.label === 'Win rate' ? `${pct}%` : value}</span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </section>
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
                            aria-label="Team A score"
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
                            aria-label="Team B score"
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
