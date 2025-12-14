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

export interface Lobby {
  id: string;
  name: string;
  creatorId: string;
  creatorName: string;
  templateId: string;
  boardSize: number;
  timePerTurnSeconds: number;
  inviteOnly: boolean;
  hasPassword?: boolean;
  password?: string; // Only available to creator
  createdAt: number;
  status: 'waiting' | 'full' | 'started';
  players: string[];
  readyPlayers: string[];
}
