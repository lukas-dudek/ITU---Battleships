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
  accuracy: number;
  avgTurnsToWin: number;
  shipsSunkPerGame: number;
  bestStreak: number;
  currentStreak: number;
}

export interface GameHistoryEntry {
  id: string;
  userId: string;
  opponentName: string;
  result: 'win' | 'loss';
  score: number;
  accuracy: number;
  turns: number;
  shipsSunk: number;
  duration: number;
  date: string;
}