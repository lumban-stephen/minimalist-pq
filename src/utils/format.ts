import type { LeaderboardSort, Player } from '../types';

export function computeWinnerScore(
  loserScore: number,
  targetScore = 11,
  winByTwo = true
): number {
  const safeLoser = Math.max(0, Math.floor(loserScore));
  const safeTarget = Math.max(1, Math.floor(targetScore));
  if (!winByTwo) {
    return safeLoser >= safeTarget ? safeLoser + 1 : safeTarget;
  }
  return safeLoser >= safeTarget - 1 ? safeLoser + 2 : safeTarget;
}

export function formatElapsed(startedAt: number | null, now: number): string {
  if (!startedAt) return '0:00';
  const totalSec = Math.max(0, Math.floor((now - startedAt) / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatWaitShort(sinceMs: number, now: number): string {
  const mins = Math.max(0, Math.floor((now - sinceMs) / 60000));
  if (mins < 1) return '<1m';
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    return `${h}h${mins % 60}m`;
  }
  return `${mins}m`;
}

export function getWinPct(player: Player): number {
  if (player.gamesPlayed === 0) return 0;
  return (player.wins / player.gamesPlayed) * 100;
}

export function sortLeaderboard(
  players: Player[],
  sortBy: LeaderboardSort,
  minGames: number
): Player[] {
  const list = [...players];
  list.sort((a, b) => {
    if (sortBy === 'winPct') {
      const aQual = a.gamesPlayed >= minGames;
      const bQual = b.gamesPlayed >= minGames;
      if (aQual !== bQual) return aQual ? -1 : 1;
      const diffPct = getWinPct(b) - getWinPct(a);
      if (Math.abs(diffPct) > 0.01) return diffPct;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.pointDiff - a.pointDiff;
    }

    if (sortBy === 'pointDiff') {
      if (b.pointDiff !== a.pointDiff) return b.pointDiff - a.pointDiff;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return getWinPct(b) - getWinPct(a);
    }

    // Default: Wins
    if (b.wins !== a.wins) return b.wins - a.wins;
    const diffPct = getWinPct(b) - getWinPct(a);
    if (Math.abs(diffPct) > 0.01) return diffPct;
    return b.pointDiff - a.pointDiff;
  });

  return list;
}

export function formatSummaryText(
  players: Player[],
  sortBy: LeaderboardSort,
  minGames: number,
  totalMatches: number
): string {
  const ranked = sortLeaderboard(players, sortBy, minGames).filter((p) => p.gamesPlayed > 0);
  const sortLabel =
    sortBy === 'winPct' ? `Win % (min ${minGames}G)` : sortBy === 'pointDiff' ? 'Pt Diff' : 'Wins';
  const dateStr = new Date().toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });

  const lines = [
    `Pickleball Open Play · ${dateStr}`,
    `${totalMatches} matches · Ranked by ${sortLabel}`,
    '---',
  ];

  ranked.forEach((p, idx) => {
    const pct = Math.round(getWinPct(p));
    const diffStr = p.pointDiff > 0 ? `+${p.pointDiff}` : `${p.pointDiff}`;
    const hasDiff = p.pointDiff !== 0;
    const suffix = hasDiff ? ` | ${diffStr}` : '';
    lines.push(`${idx + 1}. ${p.name} — ${p.wins}W-${p.losses}L (${pct}%)${suffix}`);
  });

  if (ranked.length === 0) {
    lines.push('No matches completed yet.');
  }

  return lines.join('\n');
}
