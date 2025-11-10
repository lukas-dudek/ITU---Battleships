export interface User {
  id: string;
  email: string;
  nickname: string;
  avatarUrl?: string;
  elo: number;
  createdAt: string;
}

export interface UserStatsSnapshot {
  gamesPlayed: number;
  gamesWon: number;
  winRate: number;
  avgTurnsToWin: number;
  accuracy: number;
  bestStreak: number;
  currentStreak: number;
  shipsSunkPerGame: number;
}

export interface GameHistoryEntry {
  id: string;
  opponent: string;
  result: 'win' | 'loss';
  playedAt: string;
  durationSeconds: number;
  shotsFired: number;
  accuracy: number;
  variant: 'standard' | 'short' | 'supershort';
}
