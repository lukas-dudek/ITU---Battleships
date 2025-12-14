// User types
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

// Match types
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

// Internal type for chat messages with actual sender ID
export interface ChatMessageWithSender {
    id: string;
    senderId: string;
    sentAt: string;
    body: string;
}

// Lobby types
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

// API Payloads
export interface LoginPayload {
    identifier: string;
    password: string;
}

export interface RegisterPayload {
    email: string;
    nickname: string;
    password: string;
}

export interface UpdateProfilePayload {
    avatarUrl?: string;
    nickname?: string;
    preferences?: Record<string, unknown>;
}

export interface CreateGamePayload {
    templateId: string;
    inviteOnly: boolean;
    password?: string;
}

export interface MatchmakingTicket {
    ticketId: string;
    estimatedWaitSeconds: number;
}

export interface PlaceFleetPayload {
    layout: Array<{
        id: string;
        start: { x: number; y: number };
        orientation: 'horizontal' | 'vertical';
        size: number;
    }>;
}

export interface FireShotPayload {
    matchId: string;
    coordinates: { x: number; y: number };
}

export interface SendChatPayload {
    matchId: string;
    message: string;
}

// Internal types
export interface DBUser extends User {
    passwordHash: string;
}

export interface ActiveGame {
    id: string;
    templateId: string;
    player1Id: string;
    player2Id: string;
    currentTurnPlayerId: string;
    status: 'deploying' | 'in-progress' | 'finished';
    winnerId?: string;
    player1Fleet?: FleetPlacement[];
    player2Fleet?: FleetPlacement[];
    player1Shots: Array<{ x: number; y: number; hit: boolean }>;
    player2Shots: Array<{ x: number; y: number; hit: boolean }>;
    boardSize: number;
    timePerTurn: number;
    turnStartTime: number;
    createdAt: string;
    chatMessages: ChatMessageWithSender[];
}

export interface QuickPlayRequest {
    variant: 'standard' | 'short' | 'supershort';
    ranked: boolean;
    allowGuests: boolean;
}

export interface MatchmakingQueueEntry {
    userId: string;
    variant: string;
    ranked: boolean;
    elo: number;
    allowGuests: boolean;
    isGuest: boolean;
    joinedAt: number;
    ticketId: string;
}
