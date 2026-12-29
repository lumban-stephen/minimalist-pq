import type { Match, Player, QueueSlot, SessionSettings } from '../types';

export function getMedianGamesPlayed(players: Player[]): number {
  const active = players.filter((p) => p.status !== 'left');
  if (active.length === 0) return 0;
  const sorted = active.map((p) => p.gamesPlayed).sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return Math.floor((sorted[mid - 1] + sorted[mid]) / 2);
  }
  return sorted[mid];
}

export function getBusyPlayerIds(matches: Match[]): Set<string> {
  const busy = new Set<string>();
  for (const m of matches) {
    if (m.status === 'active' || m.status === 'on_deck') {
      for (const id of [...m.teamA, ...m.teamB]) {
        busy.add(id);
      }
    }
  }
  return busy;
}

export function getActiveCourtPlayerIds(matches: Match[]): Set<string> {
  const active = new Set<string>();
  for (const m of matches) {
    if (m.status === 'active') {
      for (const id of [...m.teamA, ...m.teamB]) {
        active.add(id);
      }
    }
  }
  return active;
}

/** Build symmetric pair counts from completed/active matches for variety scoring. */
function buildHistoryCounts(matches: Match[]) {
  const partnerCounts = new Map<string, number>();
  const opponentCounts = new Map<string, number>();

  const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

  for (const m of matches) {
    if (m.status === 'on_deck') continue;
    const [a1, a2] = m.teamA;
    const [b1, b2] = m.teamB;

    const pkA = pairKey(a1, a2);
    const pkB = pairKey(b1, b2);
    partnerCounts.set(pkA, (partnerCounts.get(pkA) ?? 0) + 1);
    partnerCounts.set(pkB, (partnerCounts.get(pkB) ?? 0) + 1);

    for (const a of m.teamA) {
      for (const b of m.teamB) {
        const ok = pairKey(a, b);
        opponentCounts.set(ok, (opponentCounts.get(ok) ?? 0) + 1);
      }
    }
  }

  return {
    partners: (a: string, b: string) => partnerCounts.get(pairKey(a, b)) ?? 0,
    opponents: (a: string, b: string) => opponentCounts.get(pairKey(a, b)) ?? 0,
  };
}

/**
 * Returns waiting queue slots sorted by fairness priority:
 * - Held pairs (one partner REST/LEFT) sink to bottom.
 * - Lowest games played first.
 * - Longest wait time (oldest lastPlayedAt ?? joinedAt) next.
 */
export function buildWaitingQueue(
  players: Player[],
  matches: Match[],
  settings: SessionSettings
): QueueSlot[] {
  const busyIds = getBusyPlayerIds(matches);
  const byId = new Map(players.map((p) => [p.id, p]));
  const visited = new Set<string>();
  const slots: QueueSlot[] = [];

  for (const p of players) {
    if (visited.has(p.id)) continue;
    if (p.status === 'left') continue;
    if (busyIds.has(p.id)) continue;

    const partner = p.partnerId ? byId.get(p.partnerId) : null;

    if (partner && partner.id !== p.id && partner.partnerId === p.id) {
      if (busyIds.has(partner.id)) {
        visited.add(p.id);
        continue;
      }

      const bothActive = p.status === 'active' && partner.status === 'active';
      const eitherLeft = partner.status === 'left';

      if (bothActive) {
        visited.add(p.id);
        visited.add(partner.id);
        const key = p.id < partner.id ? `${p.id}|${partner.id}` : `${partner.id}|${p.id}`;
        slots.push({
          id: key,
          playerIds: [p.id, partner.id],
          isPair: true,
          isHeld: false,
          priorityGames: (p.gamesPlayed + partner.gamesPlayed) / 2,
          waitSince: Math.min(p.lastPlayedAt ?? p.joinedAt, partner.lastPlayedAt ?? partner.joinedAt),
        });
        continue;
      }

      if (settings.pairHoldPolicy === 'hold' && !eitherLeft) {
        visited.add(p.id);
        visited.add(partner.id);
        const key = p.id < partner.id ? `${p.id}|${partner.id}` : `${partner.id}|${p.id}`;
        slots.push({
          id: key,
          playerIds: [p.id, partner.id],
          isPair: true,
          isHeld: true,
          priorityGames: (p.gamesPlayed + partner.gamesPlayed) / 2,
          waitSince: Math.min(p.lastPlayedAt ?? p.joinedAt, partner.lastPlayedAt ?? partner.joinedAt),
        });
        continue;
      }

      if (settings.pairHoldPolicy === 'hold' && eitherLeft && p.status === 'active') {
        visited.add(p.id);
        slots.push({
          id: p.id,
          playerIds: [p.id],
          isPair: false,
          isHeld: true,
          priorityGames: p.gamesPlayed,
          waitSince: p.lastPlayedAt ?? p.joinedAt,
        });
        continue;
      }
    }

    if (p.status === 'active' || p.status === 'rest') {
      visited.add(p.id);
      slots.push({
        id: p.id,
        playerIds: [p.id],
        isPair: false,
        isHeld: false,
        priorityGames: p.gamesPlayed,
        waitSince: p.lastPlayedAt ?? p.joinedAt,
      });
    }
  }

  slots.sort((a, b) => {
    const aRest = a.playerIds.some((id) => byId.get(id)?.status === 'rest') || a.isHeld;
    const bRest = b.playerIds.some((id) => byId.get(id)?.status === 'rest') || b.isHeld;
    if (aRest !== bRest) return aRest ? 1 : -1;
    if (a.priorityGames !== b.priorityGames) return a.priorityGames - b.priorityGames;
    return a.waitSince - b.waitSince;
  });

  return slots;
}

/**
 * Selects the best 4-player match (2 teams of 2) from eligible queue slots.
 * Respects atomic partner pairs, prioritizes fewest games + longest wait,
 * penalizes repeat partners/opponents, and optionally balances A/B tiers.
 */
export function selectNextMatch(
  players: Player[],
  matches: Match[],
  settings: SessionSettings,
  excludeIds: Set<string> = new Set()
): { teamA: [string, string]; teamB: [string, string] } | null {
  const byId = new Map(players.map((p) => [p.id, p]));
  const slots = buildWaitingQueue(players, matches, settings).filter((s) => {
    if (s.isHeld) return false;
    if (s.playerIds.some((id) => excludeIds.has(id))) return false;
    if (s.playerIds.some((id) => byId.get(id)?.status !== 'active')) return false;
    return true;
  });

  // Candidate pool: take the top priority slots covering at least 8–10 players
  const pool: QueueSlot[] = [];
  let count = 0;
  for (const s of slots) {
    pool.push(s);
    count += s.playerIds.length;
    if (count >= 10 && pool.length >= 4) break;
  }

  if (count < 4) return null;

  const history = buildHistoryCounts(matches);
  const now = Date.now();

  let bestScore = Infinity;
  let bestPairing: { teamA: [string, string]; teamB: [string, string] } | null = null;

  const minGames = Math.min(
    ...slots.flatMap((s) => s.playerIds.map((id) => byId.get(id)?.gamesPlayed ?? 0))
  );

  // Enumerate valid slot combinations summing to 4 players
  const combos: QueueSlot[][] = [];
  const dfs = (idx: number, picked: QueueSlot[], playersCount: number) => {
    if (playersCount === 4) {
      combos.push([...picked]);
      return;
    }
    if (playersCount > 4 || idx >= pool.length) return;
    picked.push(pool[idx]);
    dfs(idx + 1, picked, playersCount + pool[idx].playerIds.length);
    picked.pop();
    dfs(idx + 1, picked, playersCount);
  };
  dfs(0, [], 0);

  const tierVal = (p: Player) => (p.tier === 'A' ? 2 : 1);

  for (const combo of combos) {
    const pairs = combo.filter((s) => s.isPair);
    const singles = combo.filter((s) => !s.isPair);

    const splits: Array<{ teamA: [string, string]; teamB: [string, string] }> = [];

    if (pairs.length === 2) {
      splits.push({
        teamA: [pairs[0].playerIds[0], pairs[0].playerIds[1]],
        teamB: [pairs[1].playerIds[0], pairs[1].playerIds[1]],
      });
    } else if (pairs.length === 1 && singles.length === 2) {
      splits.push({
        teamA: [pairs[0].playerIds[0], pairs[0].playerIds[1]],
        teamB: [singles[0].playerIds[0], singles[1].playerIds[0]],
      });
    } else if (singles.length === 4) {
      const [p0, p1, p2, p3] = singles.map((s) => s.playerIds[0]);
      splits.push(
        { teamA: [p0, p1], teamB: [p2, p3] },
        { teamA: [p0, p2], teamB: [p1, p3] },
        { teamA: [p0, p3], teamB: [p1, p2] }
      );
    }

    for (const split of splits) {
      const allIds = [...split.teamA, ...split.teamB];
      const allPlayers = allIds.map((id) => byId.get(id)!);

      // 1. Strongly penalize games above minimum
      let score = 0;
      for (const p of allPlayers) {
        const diff = p.gamesPlayed - minGames;
        score += diff * diff * 100 + diff * 30;
        // 2. Reward longer wait time (minutes waited subtracted from score)
        const waitedMin = Math.min(60, Math.max(0, (now - (p.lastPlayedAt ?? p.joinedAt)) / 60000));
        score -= waitedMin * 1.4;
      }

      // 3. Variety penalty (don't penalize explicitly locked pairs for being partners)
      const [a1, a2] = split.teamA;
      const [b1, b2] = split.teamB;
      const aLocked = byId.get(a1)?.partnerId === a2;
      const bLocked = byId.get(b1)?.partnerId === b2;

      if (!aLocked) score += history.partners(a1, a2) * 28;
      if (!bLocked) score += history.partners(b1, b2) * 28;

      for (const a of split.teamA) {
        for (const b of split.teamB) {
          score += history.opponents(a, b) * 14;
        }
      }

      // 4. Optional skill tier balancing (minimize strength difference between teams)
      if (settings.useSkillTiers) {
        const sumA = tierVal(byId.get(a1)!) + tierVal(byId.get(a2)!);
        const sumB = tierVal(byId.get(b1)!) + tierVal(byId.get(b2)!);
        score += Math.abs(sumA - sumB) * 18;
      }

      if (score < bestScore) {
        bestScore = score;
        bestPairing = split;
      }
    }
  }

  return bestPairing;
}
