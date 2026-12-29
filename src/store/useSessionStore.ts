import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Court,
  Match,
  Player,
  PlayerStatus,
  Session,
  SessionSettings,
  SessionSnapshot,
  SkillTier,
} from '../types';
import { getMedianGamesPlayed, selectNextMatch } from '../utils/matchmaking';

const DEFAULT_SETTINGS: SessionSettings = {
  autoFillFromOnDeck: true,
  useSkillTiers: false,
  pairHoldPolicy: 'hold',
  minGamesForLeaderboard: 3,
  onDeckCount: 2,
  recordScores: true,
  targetScore: 11,
  winByTwo: true,
  showLeaderboardCharts: false,
};

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function cloneSnapshot(
  label: string,
  courts: Court[],
  players: Player[],
  matches: Match[]
): SessionSnapshot {
  return {
    label,
    courts: JSON.parse(JSON.stringify(courts)) as Court[],
    players: JSON.parse(JSON.stringify(players)) as Player[],
    matches: JSON.parse(JSON.stringify(matches)) as Match[],
    timestamp: Date.now(),
  };
}

function pushUndo(
  stack: SessionSnapshot[],
  snapshot: SessionSnapshot
): SessionSnapshot[] {
  return [snapshot, ...stack].slice(0, 12);
}

function recomputeTopUpOnDeck(
  players: Player[],
  matches: Match[],
  settings: SessionSettings
): Match[] {
  const nextMatches = [...matches];
  const onDeckMatches = nextMatches.filter((m) => m.status === 'on_deck');
  const needed = Math.max(0, settings.onDeckCount - onDeckMatches.length);

  for (let i = 0; i < needed; i++) {
    const pick = selectNextMatch(players, nextMatches, settings);
    if (!pick) break;
    nextMatches.push({
      id: uid('m'),
      courtId: null,
      teamA: pick.teamA,
      teamB: pick.teamB,
      status: 'on_deck',
      locked: false,
      startedAt: null,
      endedAt: null,
    });
  }

  return nextMatches;
}

function replacePlayerInMatch(
  match: Match,
  fromId: string,
  toId: string
): Match {
  const teamA: [string, string] = [
    match.teamA[0] === fromId ? toId : match.teamA[0],
    match.teamA[1] === fromId ? toId : match.teamA[1],
  ];
  const teamB: [string, string] = [
    match.teamB[0] === fromId ? toId : match.teamB[0],
    match.teamB[1] === fromId ? toId : match.teamB[1],
  ];
  return { ...match, teamA, teamB };
}

function removeMatchesContaining(
  matches: Match[],
  playerIds: Set<string>,
  courts: Court[]
): { matches: Match[]; courts: Court[] } {
  const removedOnDeck = new Set<string>();
  const kept = matches.filter((m) => {
    if (m.status !== 'on_deck') return true;
    const hit = [...m.teamA, ...m.teamB].some((id) => playerIds.has(id));
    if (hit) removedOnDeck.add(m.id);
    return !hit;
  });
  return {
    matches: kept,
    courts: courts.map((c) =>
      c.currentMatchId && removedOnDeck.has(c.currentMatchId)
        ? { ...c, currentMatchId: null }
        : c
    ),
  };
}

function createInitialSession(
  names: string[],
  courtCount: number,
  initialSettings?: Partial<SessionSettings>
): Session {
  const now = Date.now();
  const players: Player[] = names.map((name, i) => ({
    id: uid('p'),
    name,
    status: 'active',
    partnerId: null,
    tier: i % 2 === 0 ? 'A' : 'B',
    gamesPlayed: 0,
    wins: 0,
    losses: 0,
    pointDiff: 0,
    lastPlayedAt: null,
    joinedAt: now + i, // preserve pasted order for initial tiebreak
  }));

  const courts: Court[] = Array.from({ length: Math.max(1, courtCount) }, (_, i) => ({
    id: i + 1,
    label: `Court ${i + 1}`,
    currentMatchId: null,
  }));

  const matches: Match[] = [];
  const settings = { ...DEFAULT_SETTINGS, ...initialSettings };

  // Populate initial courts
  for (const court of courts) {
    const pick = selectNextMatch(players, matches, settings);
    if (!pick) break;
    const match: Match = {
      id: uid('m'),
      courtId: court.id,
      teamA: pick.teamA,
      teamB: pick.teamB,
      status: 'active',
      startedAt: now,
      endedAt: null,
    };
    matches.push(match);
    court.currentMatchId = match.id;
  }

  // Populate initial On Deck
  const populatedMatches = recomputeTopUpOnDeck(players, matches, settings);

  return {
    id: uid('s'),
    createdAt: now,
    courts,
    players,
    matches: populatedMatches,
    settings,
    undoStack: [],
  };
}

export interface ToastMessage {
  id: number;
  text: string;
  canUndo?: boolean;
}

interface SessionStore {
  session: Session | null;
  toast: ToastMessage | null;
  clearToast: () => void;
  showToast: (text: string, canUndo?: boolean) => void;

  // Session lifecycle
  startSession: (
    names: string[],
    courtCount: number,
    initialSettings?: Partial<SessionSettings>
  ) => void;
  resetSession: () => void;
  updateSettings: (partial: Partial<SessionSettings>) => void;

  // Courts
  addCourt: () => void;
  removeCourt: (courtId: number) => void;
  assignOnDeckToCourt: (matchId: string, courtId?: number) => void;
  fillEmptyCourt: (courtId: number) => void;

  // On Deck
  refreshOnDeck: (matchId?: string) => void;
  toggleOnDeckLock: (matchId: string) => void;
  generateOnDeck: () => void;

  // Matches
  finishMatch: (
    courtId: number,
    winner: 'A' | 'B',
    scoreA?: number,
    scoreB?: number
  ) => void;
  updateMatchResult: (
    matchId: string,
    winner: 'A' | 'B',
    scoreA?: number,
    scoreB?: number
  ) => void;

  // Players & Roster
  addPlayer: (name: string, startMode: 'zero' | 'median', tier?: SkillTier) => void;
  addBulkPlayers: (names: string[], startMode: 'zero' | 'median') => void;
  setPlayerStatus: (playerId: string, status: PlayerStatus) => void;
  setPlayerTier: (playerId: string, tier: SkillTier) => void;
  renamePlayer: (playerId: string, name: string) => void;
  removePlayer: (playerId: string) => void;

  // Partner Locking
  pairPlayers: (playerAId: string, playerBId: string) => void;
  unpairPlayer: (playerId: string) => void;

  // Swapping
  swapPlayers: (sourceId: string, targetId: string, ignorePair?: boolean) => { ok: boolean; reason?: string };

  // Undo
  undoLast: () => void;
}

export const useSessionStore = create<SessionStore>()(
  persist(
    (set, get) => ({
      session: null,
      toast: null,

      clearToast: () => set({ toast: null }),
      showToast: (text, canUndo = false) =>
        set({ toast: { id: Date.now(), text, canUndo } }),

      startSession: (names, courtCount, initialSettings) => {
        const cleanNames = names.map((n) => n.trim()).filter(Boolean);
        if (cleanNames.length < 2) return;
        const session = createInitialSession(cleanNames, courtCount, initialSettings);
        set({
          session,
          toast: { id: Date.now(), text: `Started with ${cleanNames.length} players` },
        });
      },

      resetSession: () => set({ session: null, toast: null }),

      updateSettings: (partial) => {
        const s = get().session;
        if (!s) return;
        const nextSettings = { ...s.settings, ...partial };
        const nextMatches = recomputeTopUpOnDeck(s.players, s.matches, nextSettings);
        set({
          session: {
            ...s,
            settings: nextSettings,
            matches: nextMatches,
          },
        });
      },

      addCourt: () => {
        const s = get().session;
        if (!s) return;
        const maxId = s.courts.reduce((acc, c) => Math.max(acc, c.id), 0);
        const newCourt: Court = {
          id: maxId + 1,
          label: `Court ${maxId + 1}`,
          currentMatchId: null,
        };
        set({
          session: {
            ...s,
            courts: [...s.courts, newCourt],
          },
          toast: { id: Date.now(), text: `Added ${newCourt.label}` },
        });
      },

      removeCourt: (courtId) => {
        const s = get().session;
        if (!s || s.courts.length <= 1) return;
        const court = s.courts.find((c) => c.id === courtId);
        if (!court) return;

        const snapshot = cloneSnapshot(`Removed ${court.label}`, s.courts, s.players, s.matches);
        let nextMatches = s.matches;
        if (court.currentMatchId) {
          nextMatches = s.matches.map((m) =>
            m.id === court.currentMatchId
              ? { ...m, status: 'on_deck', courtId: null, startedAt: null, locked: false }
              : m
          );
        }

        set({
          session: {
            ...s,
            courts: s.courts.filter((c) => c.id !== courtId),
            matches: nextMatches,
            undoStack: pushUndo(s.undoStack, snapshot),
          },
          toast: { id: Date.now(), text: `Removed ${court.label}`, canUndo: true },
        });
      },

      assignOnDeckToCourt: (matchId, targetCourtId) => {
        const s = get().session;
        if (!s) return;
        const match = s.matches.find((m) => m.id === matchId && m.status === 'on_deck');
        if (!match) return;

        const court = targetCourtId
          ? s.courts.find((c) => c.id === targetCourtId && !c.currentMatchId)
          : s.courts.find((c) => !c.currentMatchId);

        if (!court) {
          get().showToast('No open court');
          return;
        }

        const snapshot = cloneSnapshot(`Assigned to ${court.label}`, s.courts, s.players, s.matches);
        const now = Date.now();
        let nextMatches = s.matches.map((m) =>
          m.id === matchId
            ? { ...m, status: 'active' as const, courtId: court.id, startedAt: now, locked: false }
            : m
        );
        const nextCourts = s.courts.map((c) =>
          c.id === court.id ? { ...c, currentMatchId: matchId } : c
        );
        nextMatches = recomputeTopUpOnDeck(s.players, nextMatches, s.settings);

        set({
          session: {
            ...s,
            courts: nextCourts,
            matches: nextMatches,
            undoStack: pushUndo(s.undoStack, snapshot),
          },
          toast: { id: Date.now(), text: `Started on ${court.label}`, canUndo: true },
        });
      },

      fillEmptyCourt: (courtId) => {
        const s = get().session;
        if (!s) return;
        const court = s.courts.find((c) => c.id === courtId);
        if (!court || court.currentMatchId) return;

        const firstOnDeck = s.matches.find((m) => m.status === 'on_deck');
        if (firstOnDeck) {
          get().assignOnDeckToCourt(firstOnDeck.id, courtId);
          return;
        }

        const pick = selectNextMatch(s.players, s.matches, s.settings);
        if (!pick) {
          get().showToast('Need 4 active players');
          return;
        }

        const now = Date.now();
        const match: Match = {
          id: uid('m'),
          courtId,
          teamA: pick.teamA,
          teamB: pick.teamB,
          status: 'active',
          startedAt: now,
          endedAt: null,
        };
        const nextMatches = recomputeTopUpOnDeck(s.players, [...s.matches, match], s.settings);
        set({
          session: {
            ...s,
            courts: s.courts.map((c) =>
              c.id === courtId ? { ...c, currentMatchId: match.id } : c
            ),
            matches: nextMatches,
          },
          toast: { id: Date.now(), text: `Filled ${court.label}` },
        });
      },

      refreshOnDeck: (matchId) => {
        const s = get().session;
        if (!s) return;

        if (matchId) {
          const target = s.matches.find((m) => m.id === matchId && m.status === 'on_deck');
          if (!target || target.locked) return;
          const withoutTarget = s.matches.filter((m) => m.id !== matchId);
          const excludeIds = new Set<string>([...target.teamA, ...target.teamB]);
          // Try finding fresh players first; fall back to allowing existing players with new pairing
          let pick = selectNextMatch(s.players, withoutTarget, s.settings, excludeIds);
          if (!pick) {
            pick = selectNextMatch(s.players, withoutTarget, s.settings);
          }
          if (!pick) return;

          const nextMatches = s.matches.map((m) =>
            m.id === matchId
              ? { ...m, teamA: pick!.teamA, teamB: pick!.teamB }
              : m
          );
          set({
            session: { ...s, matches: nextMatches },
            toast: { id: Date.now(), text: 'Shuffled On Deck' },
          });
          return;
        }

        // Refresh all unlocked on_deck matches
        const kept = s.matches.filter((m) => !(m.status === 'on_deck' && !m.locked));
        const nextMatches = recomputeTopUpOnDeck(s.players, kept, s.settings);
        set({
          session: { ...s, matches: nextMatches },
          toast: { id: Date.now(), text: 'Queue refreshed' },
        });
      },

      toggleOnDeckLock: (matchId) => {
        const s = get().session;
        if (!s) return;
        set({
          session: {
            ...s,
            matches: s.matches.map((m) =>
              m.id === matchId ? { ...m, locked: !m.locked } : m
            ),
          },
        });
      },

      generateOnDeck: () => {
        const s = get().session;
        if (!s) return;
        const nextMatches = recomputeTopUpOnDeck(s.players, s.matches, s.settings);
        set({ session: { ...s, matches: nextMatches } });
      },

      finishMatch: (courtId, winner, scoreA, scoreB) => {
        const s = get().session;
        if (!s) return;
        const court = s.courts.find((c) => c.id === courtId);
        if (!court || !court.currentMatchId) return;
        const match = s.matches.find((m) => m.id === court.currentMatchId);
        if (!match) return;

        const snapshot = cloneSnapshot(
          `${court.label} (${winner} Won)`,
          s.courts,
          s.players,
          s.matches
        );

        const now = Date.now();
        const hasScores = typeof scoreA === 'number' && typeof scoreB === 'number';
        const diffA = hasScores ? scoreA - scoreB : 0;

        const nextPlayers = s.players.map((p) => {
          const inA = match.teamA.includes(p.id);
          const inB = match.teamB.includes(p.id);
          if (!inA && !inB) return p;
          const won = (inA && winner === 'A') || (inB && winner === 'B');
          const diff = inA ? diffA : -diffA;
          return {
            ...p,
            gamesPlayed: p.gamesPlayed + 1,
            wins: p.wins + (won ? 1 : 0),
            losses: p.losses + (won ? 0 : 1),
            pointDiff: p.pointDiff + diff,
            lastPlayedAt: now,
          };
        });

        let nextMatches = s.matches.map((m) =>
          m.id === match.id
            ? {
                ...m,
                status: 'completed' as const,
                endedAt: now,
                winner,
                scoreA: hasScores ? scoreA : undefined,
                scoreB: hasScores ? scoreB : undefined,
              }
            : m
        );

        let nextCourts = s.courts.map((c) =>
          c.id === courtId ? { ...c, currentMatchId: null } : c
        );

        // Auto-fill from On Deck if enabled
        if (s.settings.autoFillFromOnDeck) {
          const nextUp = nextMatches.find((m) => m.status === 'on_deck');
          if (nextUp) {
            nextMatches = nextMatches.map((m) =>
              m.id === nextUp.id
                ? {
                    ...m,
                    status: 'active' as const,
                    courtId,
                    startedAt: now,
                    locked: false,
                  }
                : m
            );
            nextCourts = nextCourts.map((c) =>
              c.id === courtId ? { ...c, currentMatchId: nextUp.id } : c
            );
          }
        }

        nextMatches = recomputeTopUpOnDeck(nextPlayers, nextMatches, s.settings);

        set({
          session: {
            ...s,
            courts: nextCourts,
            players: nextPlayers,
            matches: nextMatches,
            undoStack: pushUndo(s.undoStack, snapshot),
          },
          toast: {
            id: Date.now(),
            text: `Team ${winner} won · ${court.label}`,
            canUndo: true,
          },
        });
      },

      updateMatchResult: (matchId, newWinner, newScoreA, newScoreB) => {
        const s = get().session;
        if (!s) return;
        const match = s.matches.find((m) => m.id === matchId && m.status === 'completed');
        if (!match || !match.winner) return;

        const snapshot = cloneSnapshot('Edited match', s.courts, s.players, s.matches);

        const oldHasScores = typeof match.scoreA === 'number' && typeof match.scoreB === 'number';
        const oldDiffA = oldHasScores ? (match.scoreA! - match.scoreB!) : 0;
        const newHasScores = typeof newScoreA === 'number' && typeof newScoreB === 'number';
        const newDiffA = newHasScores ? newScoreA - newScoreB : 0;

        const nextPlayers = s.players.map((p) => {
          const inA = match.teamA.includes(p.id);
          const inB = match.teamB.includes(p.id);
          if (!inA && !inB) return p;

          const oldWon = (inA && match.winner === 'A') || (inB && match.winner === 'B');
          const newWon = (inA && newWinner === 'A') || (inB && newWinner === 'B');
          const oldDiff = inA ? oldDiffA : -oldDiffA;
          const newDiff = inA ? newDiffA : -newDiffA;

          return {
            ...p,
            wins: p.wins - (oldWon ? 1 : 0) + (newWon ? 1 : 0),
            losses: p.losses - (oldWon ? 0 : 1) + (newWon ? 0 : 1),
            pointDiff: p.pointDiff - oldDiff + newDiff,
          };
        });

        const nextMatches = s.matches.map((m) =>
          m.id === matchId
            ? {
                ...m,
                winner: newWinner,
                scoreA: newHasScores ? newScoreA : undefined,
                scoreB: newHasScores ? newScoreB : undefined,
              }
            : m
        );

        set({
          session: {
            ...s,
            players: nextPlayers,
            matches: nextMatches,
            undoStack: pushUndo(s.undoStack, snapshot),
          },
          toast: { id: Date.now(), text: 'Match updated', canUndo: true },
        });
      },

      addPlayer: (name, startMode, tier) => {
        const s = get().session;
        const clean = name.trim();
        if (!s || !clean) return;
        const startGames = startMode === 'median' ? getMedianGamesPlayed(s.players) : 0;
        const newPlayer: Player = {
          id: uid('p'),
          name: clean,
          status: 'active',
          partnerId: null,
          tier: tier ?? 'B',
          gamesPlayed: startGames,
          wins: 0,
          losses: 0,
          pointDiff: 0,
          lastPlayedAt: startMode === 'median' ? Date.now() : null,
          joinedAt: Date.now(),
        };
        const nextPlayers = [...s.players, newPlayer];
        const nextMatches = recomputeTopUpOnDeck(nextPlayers, s.matches, s.settings);
        set({
          session: { ...s, players: nextPlayers, matches: nextMatches },
          toast: { id: Date.now(), text: `Added ${clean} (${startGames}G)` },
        });
      },

      addBulkPlayers: (names, startMode) => {
        const s = get().session;
        if (!s || names.length === 0) return;
        const existing = new Set(s.players.map((p) => p.name.toLowerCase()));
        const unique = names.map((n) => n.trim()).filter((n) => n && !existing.has(n.toLowerCase()));
        if (unique.length === 0) {
          get().showToast('No new players to add');
          return;
        }
        const now = Date.now();
        const startGames = startMode === 'median' ? getMedianGamesPlayed(s.players) : 0;
        const added: Player[] = unique.map((name, i) => ({
          id: uid('p'),
          name,
          status: 'active',
          partnerId: null,
          tier: 'B',
          gamesPlayed: startGames,
          wins: 0,
          losses: 0,
          pointDiff: 0,
          lastPlayedAt: startMode === 'median' ? now : null,
          joinedAt: now + i,
        }));
        const nextPlayers = [...s.players, ...added];
        const nextMatches = recomputeTopUpOnDeck(nextPlayers, s.matches, s.settings);
        set({
          session: { ...s, players: nextPlayers, matches: nextMatches },
          toast: { id: Date.now(), text: `Added ${added.length} players` },
        });
      },

      setPlayerStatus: (playerId, status) => {
        const s = get().session;
        if (!s) return;
        const target = s.players.find((p) => p.id === playerId);
        if (!target || target.status === status) return;

        let nextPlayers = s.players.map((p) =>
          p.id === playerId ? { ...p, status } : p
        );

        // If policy is 'break' and player went rest/left, break partner lock
        if (status !== 'active' && target.partnerId && s.settings.pairHoldPolicy === 'break') {
          nextPlayers = nextPlayers.map((p) =>
            p.id === playerId || p.id === target.partnerId
              ? { ...p, partnerId: null }
              : p
          );
        }

        let nextMatches = s.matches;
        let nextCourts = s.courts;
        if (status !== 'active') {
          const affected = new Set<string>([playerId]);
          if (target.partnerId && s.settings.pairHoldPolicy === 'hold') {
            affected.add(target.partnerId);
          }
          const cleaned = removeMatchesContaining(nextMatches, affected, nextCourts);
          nextMatches = cleaned.matches;
          nextCourts = cleaned.courts;
        }

        nextMatches = recomputeTopUpOnDeck(nextPlayers, nextMatches, s.settings);

        set({
          session: {
            ...s,
            courts: nextCourts,
            players: nextPlayers,
            matches: nextMatches,
          },
        });
      },

      setPlayerTier: (playerId, tier) => {
        const s = get().session;
        if (!s) return;
        set({
          session: {
            ...s,
            players: s.players.map((p) =>
              p.id === playerId ? { ...p, tier } : p
            ),
          },
        });
      },

      renamePlayer: (playerId, name) => {
        const s = get().session;
        const clean = name.trim();
        if (!s || !clean) return;
        set({
          session: {
            ...s,
            players: s.players.map((p) =>
              p.id === playerId ? { ...p, name: clean } : p
            ),
          },
        });
      },

      removePlayer: (playerId) => {
        const s = get().session;
        if (!s) return;
        const target = s.players.find((p) => p.id === playerId);
        if (!target) return;
        const snapshot = cloneSnapshot(`Removed ${target.name}`, s.courts, s.players, s.matches);
        const nextPlayers = s.players
          .filter((p) => p.id !== playerId)
          .map((p) => (p.partnerId === playerId ? { ...p, partnerId: null } : p));
        const cleaned = removeMatchesContaining(s.matches, new Set([playerId]), s.courts);
        const nextMatches = recomputeTopUpOnDeck(nextPlayers, cleaned.matches, s.settings);
        set({
          session: {
            ...s,
            courts: cleaned.courts,
            players: nextPlayers,
            matches: nextMatches,
            undoStack: pushUndo(s.undoStack, snapshot),
          },
          toast: { id: Date.now(), text: `Removed ${target.name}`, canUndo: true },
        });
      },

      pairPlayers: (playerAId, playerBId) => {
        const s = get().session;
        if (!s || playerAId === playerBId) return;
        const a = s.players.find((p) => p.id === playerAId);
        const b = s.players.find((p) => p.id === playerBId);
        if (!a || !b) return;

        const oldPartners = new Set<string>();
        if (a.partnerId) oldPartners.add(a.partnerId);
        if (b.partnerId) oldPartners.add(b.partnerId);

        const nextPlayers = s.players.map((p) => {
          if (p.id === playerAId) return { ...p, partnerId: playerBId };
          if (p.id === playerBId) return { ...p, partnerId: playerAId };
          if (oldPartners.has(p.id)) return { ...p, partnerId: null };
          return p;
        });

        // Clear any unlocked on_deck matches containing either player so they regroup atomically
        const nextMatches = recomputeTopUpOnDeck(
          nextPlayers,
          s.matches.filter((m) => {
            if (m.status !== 'on_deck' || m.locked) return true;
            const hasA = [...m.teamA, ...m.teamB].includes(playerAId);
            const hasB = [...m.teamA, ...m.teamB].includes(playerBId);
            if (!hasA && !hasB) return true;
            // Keep if already on the same team
            const sameTeam =
              (m.teamA.includes(playerAId) && m.teamA.includes(playerBId)) ||
              (m.teamB.includes(playerAId) && m.teamB.includes(playerBId));
            return sameTeam;
          }),
          s.settings
        );

        set({
          session: { ...s, players: nextPlayers, matches: nextMatches },
          toast: { id: Date.now(), text: `Paired ${a.name} & ${b.name}` },
        });
      },

      unpairPlayer: (playerId) => {
        const s = get().session;
        if (!s) return;
        const target = s.players.find((p) => p.id === playerId);
        if (!target || !target.partnerId) return;
        const partnerId = target.partnerId;
        set({
          session: {
            ...s,
            players: s.players.map((p) =>
              p.id === playerId || p.id === partnerId
                ? { ...p, partnerId: null }
                : p
            ),
          },
          toast: { id: Date.now(), text: `Unpaired ${target.name}` },
        });
      },

      swapPlayers: (sourceId, targetId, ignorePair = false) => {
        const s = get().session;
        if (!s || sourceId === targetId) return { ok: false };

        const byId = new Map(s.players.map((p) => [p.id, p]));
        const pA = byId.get(sourceId);
        const pB = byId.get(targetId);
        if (!pA || !pB) return { ok: false };

        const aPartner = !ignorePair && pA.partnerId ? byId.get(pA.partnerId) : null;
        const bPartner = !ignorePair && pB.partnerId ? byId.get(pB.partnerId) : null;

        // Avoid swapping a player with their own locked partner
        if (aPartner?.id === pB.id) {
          return { ok: false, reason: 'Already paired' };
        }

        const findMatch = (id: string) =>
          s.matches.find(
            (m) =>
              (m.status === 'active' || m.status === 'on_deck') &&
              (m.teamA.includes(id) || m.teamB.includes(id))
          );

        const snapshot = cloneSnapshot(
          `Swapped ${pA.name} ↔ ${pB.name}`,
          s.courts,
          s.players,
          s.matches
        );

        let nextPlayers = s.players;
        let nextMatches = [...s.matches];

        // If ignoring pair lock, break locks on involved players first
        if (ignorePair) {
          nextPlayers = nextPlayers.map((p) => {
            if (p.id === pA.id || p.id === pA.partnerId || p.id === pB.id || p.id === pB.partnerId) {
              return { ...p, partnerId: null };
            }
            return p;
          });
        }

        const aMatch = findMatch(pA.id);
        const bMatch = findMatch(pB.id);

        // Helper for single player swap between match/queue positions
        const doSingleSwap = (id1: string, id2: string) => {
          const m1 = nextMatches.find(
            (m) =>
              (m.status === 'active' || m.status === 'on_deck') &&
              (m.teamA.includes(id1) || m.teamB.includes(id1))
          );
          const m2 = nextMatches.find(
            (m) =>
              (m.status === 'active' || m.status === 'on_deck') &&
              (m.teamA.includes(id2) || m.teamB.includes(id2))
          );

          if (m1 && m2 && m1.id === m2.id) {
            nextMatches = nextMatches.map((m) => {
              if (m.id !== m1.id) return m;
              const swap = (id: string) => (id === id1 ? id2 : id === id2 ? id1 : id);
              return {
                ...m,
                teamA: [swap(m.teamA[0]), swap(m.teamA[1])],
                teamB: [swap(m.teamB[0]), swap(m.teamB[1])],
              };
            });
          } else {
            nextMatches = nextMatches.map((m) => {
              if (m1 && m.id === m1.id) return replacePlayerInMatch(m, id1, id2);
              if (m2 && m.id === m2.id) return replacePlayerInMatch(m, id2, id1);
              return m;
            });
          }
        };

        // Atomic pair swap if both are paired (and partners aren't the same)
        if (!ignorePair && aPartner && bPartner) {
          doSingleSwap(pA.id, pB.id);
          doSingleSwap(aPartner.id, bPartner.id);
        } else if (!ignorePair && (aPartner || bPartner)) {
          // One is a locked pair and the other is a single.
          // If the single is in a match, find their teammate to swap the whole team atomically!
          const pairLead = aPartner ? pA : pB;
          const pairMate = aPartner ? aPartner : bPartner!;
          const single = aPartner ? pB : pA;
          const singleMatch = aPartner ? bMatch : aMatch;
          const pairMatch = aPartner ? aMatch : bMatch;

          if (singleMatch && (!pairMatch || pairMatch.id !== singleMatch.id)) {
            const team = singleMatch.teamA.includes(single.id)
              ? singleMatch.teamA
              : singleMatch.teamB;
            const singleMateId = team[0] === single.id ? team[1] : team[0];
            doSingleSwap(pairLead.id, single.id);
            doSingleSwap(pairMate.id, singleMateId);
          } else if (pairMatch && !singleMatch) {
            return { ok: false, reason: 'Unlock pair to swap solo' };
          } else {
            return { ok: false, reason: 'Unlock pair to swap solo' };
          }
        } else {
          // Both are single (or ignorePair is true)
          doSingleSwap(pA.id, pB.id);
        }

        const label =
          !ignorePair && aPartner && bPartner
            ? `Swapped ${pA.name}/${aPartner.name} ↔ ${pB.name}/${bPartner.name}`
            : `Swapped ${pA.name} ↔ ${pB.name}`;

        set({
          session: {
            ...s,
            players: nextPlayers,
            matches: nextMatches,
            undoStack: pushUndo(s.undoStack, snapshot),
          },
          toast: { id: Date.now(), text: label, canUndo: true },
        });
        return { ok: true };
      },

      undoLast: () => {
        const s = get().session;
        if (!s || s.undoStack.length === 0) return;
        const [latest, ...rest] = s.undoStack;
        set({
          session: {
            ...s,
            courts: latest.courts,
            players: latest.players,
            matches: latest.matches,
            undoStack: rest,
          },
          toast: { id: Date.now(), text: `Undid: ${latest.label}` },
        });
      },
    }),
    {
      name: 'minimalist-pq-session-v1',
      partialize: (state) => ({ session: state.session }),
    }
  )
);
