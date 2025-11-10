export interface QuickPlayRequest {
  variant: 'standard' | 'short' | 'supershort';
  ranked: boolean;
  allowGuests: boolean;
}

export interface LeaderboardEntry {
  position: number;
  nickname: string;
  elo: number;
  winRate: number;
  streak: number;
}

export interface GameTemplate {
  id: string;
  name: string;
  boardSize: number;
  timePerTurnSeconds: number;
  description: string;
}
