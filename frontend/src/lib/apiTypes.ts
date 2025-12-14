import type { GameHistoryEntry, User, UserStatsSnapshot } from '@/types/user';
import type { ChatMessage, MatchState } from '@/types/match';
import type {
  GameTemplate,
  LeaderboardEntry,
  Lobby,
} from '@/types/lobby';
import type { QuickPlayRequest } from '@/types/lobby';

export type { QuickPlayRequest };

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

export interface ApiShape {
  auth: {
    login: (payload: LoginPayload) => Promise<User>;
    register: (payload: RegisterPayload) => Promise<User>;
    fetchProfile: () => Promise<User>;
    updateProfile: (payload: UpdateProfilePayload) => Promise<User>;
    guestLogin: () => Promise<User>;
    logout: () => Promise<void>;
    reconnectSocket: (token: string) => void;
  };
  stats: {
    fetchSnapshot: () => Promise<UserStatsSnapshot>;
    fetchHistory: () => Promise<GameHistoryEntry[]>;
  };
  lobby: {
    quickPlay: (payload: QuickPlayRequest) => Promise<MatchmakingTicket>;
    createGame: (payload: CreateGamePayload) => Promise<MatchState>;
    fetchTemplates: () => Promise<GameTemplate[]>;
    leaderboard: () => Promise<LeaderboardEntry[]>;
    fetchLobbies: () => Promise<Lobby[]>;
    getLobby: (lobbyId: string) => Promise<Lobby>;
    joinLobby: (lobbyId: string, password?: string) => Promise<Lobby>;
    leaveLobby: (lobbyId: string) => Promise<void>;
    updatePassword: (lobbyId: string, password: string | null) => Promise<{ hasPassword: boolean }>;
  };
  match: {
    fetchState: (matchId: string) => Promise<MatchState>;
    placeFleet: (matchId: string, payload: PlaceFleetPayload) => Promise<void>;
    fire: (payload: FireShotPayload) => Promise<MatchState>;
    sendChat: (payload: SendChatPayload) => Promise<ChatMessage>;
    subscribe: (matchId: string, cb: (state: MatchState) => void) => () => void;
  };
}
