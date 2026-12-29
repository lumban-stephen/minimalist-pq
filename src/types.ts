export type PlayerStatus = 'active' | 'rest' | 'left';
export type SkillTier = 'A' | 'B';
export type LeaderboardSort = 'wins' | 'winPct' | 'pointDiff';

export interface Player {
  id: string;
  name: string;
  status: PlayerStatus;
  partnerId: string | null;
  tier?: SkillTier;
  gamesPlayed: number;
  wins: number;
  losses: number;
  pointDiff: number;
  lastPlayedAt: number | null;
  joinedAt: number;
}

export interface Match {
  id: string;
  courtId: number | null; // null while on_deck
  teamA: [string, string];
  teamB: [string, string];
  status: 'on_deck' | 'active' | 'completed';
  locked?: boolean; // staging lock for on_deck matches
  startedAt: number | null;
  endedAt: number | null;
  winner?: 'A' | 'B';
  scoreA?: number;
  scoreB?: number;
}

export interface Court {
  id: number;
  label: string;
  currentMatchId: string | null;
}

export interface SessionSnapshot {
  label: string;
  courts: Court[];
  players: Player[];
  matches: Match[];
  timestamp: number;
}

export interface SessionSettings {
  autoFillFromOnDeck: boolean;
  useSkillTiers: boolean;
  pairHoldPolicy: 'hold' | 'break';
  minGamesForLeaderboard: number;
  onDeckCount: number;
  recordScores: boolean;
  targetScore: number;
  winByTwo: boolean;
  showLeaderboardCharts: boolean;
}

export interface Session {
  id: string;
  createdAt: number;
  courts: Court[];
  players: Player[];
  matches: Match[];
  settings: SessionSettings;
  undoStack: SessionSnapshot[];
}

export interface QueueSlot {
  id: string; // player.id or sorted pair key
  playerIds: string[]; // length 1 or 2
  isPair: boolean;
  isHeld: boolean; // true if paired and one partner is rest/left
  priorityGames: number;
  waitSince: number;
}
