export type CellState = 'unknown' | 'miss' | 'hit' | 'sunk' | 'ship';

export interface BoardCell {
  x: number;
  y: number;
  state: CellState;
  lastPlayed?: boolean;
}

export interface FleetPlacement {
  id: string;
  size: number;
  orientation: 'horizontal' | 'vertical';
  coordinates: Array<{ x: number; y: number }>;
  sunk: boolean;
}

export interface MatchState {
  id: string;
  templateId: string;
  status: 'lobby' | 'deploying' | 'in-progress' | 'finished';
  currentTurn: 'self' | 'opponent';
  timerSeconds: number;
  boardSize: number;
  ownBoard: BoardCell[][];
  opponentBoard: BoardCell[][];
  fleet: FleetPlacement[];
  opponentFleetEstimate: FleetPlacement[];
  opponentReady?: boolean;
  chatEnabled: boolean;
  winnerId?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'self' | 'opponent' | 'system';
  sentAt: string;
  body: string;
}
