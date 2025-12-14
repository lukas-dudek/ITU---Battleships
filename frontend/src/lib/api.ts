// src/lib/api.ts
import type { ApiShape } from '@/lib/apiTypes';
import type { User, UserStatsSnapshot, GameHistoryEntry } from '@/types/user';
import type {
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
  QuickPlayRequest,
  MatchmakingTicket,
  CreateGamePayload,
  PlaceFleetPayload,
  FireShotPayload,
  SendChatPayload
} from '@/lib/apiTypes';
import type { MatchState, ChatMessage } from '@/types/match';
import type { GameTemplate, LeaderboardEntry, Lobby } from '@/types/lobby';
import { socketClient } from './socketClient';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// Storage keys
const STORAGE = {
  token: 'battleship_token',
  currentUser: 'battleship_user',
};

// Helper to get auth token
const getToken = (): string | null => {
  return localStorage.getItem(STORAGE.token);
};

// Helper to make authenticated requests
async function fetchAPI(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  return response;
}

// ===== AUTH API =====
const authApi = {
  async login(payload: LoginPayload): Promise<User> {
    const response = await fetchAPI('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Login failed');
    }

    const data = await response.json();

    // Store token and user
    localStorage.setItem(STORAGE.token, data.token);
    localStorage.setItem(STORAGE.currentUser, JSON.stringify(data.user));

    // Connect to WebSocket
    socketClient.connect(data.token);

    console.log('✅ Login successful:', data.user.nickname);
    return data.user;
  },

  async guestLogin(): Promise<User> {
    const response = await fetchAPI('/auth/guest', {
      method: 'POST',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Guest login failed');
    }

    const data = await response.json();

    // Store token and user
    localStorage.setItem(STORAGE.token, data.token);
    localStorage.setItem(STORAGE.currentUser, JSON.stringify(data.user));

    // Connect to WebSocket
    socketClient.connect(data.token);

    console.log('✅ Guest login successful:', data.user.nickname);
    return data.user;
  },

  async register(payload: RegisterPayload): Promise<User> {
    const response = await fetchAPI('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Registration failed');
    }

    const data = await response.json();

    // Store token and user
    localStorage.setItem(STORAGE.token, data.token);
    localStorage.setItem(STORAGE.currentUser, JSON.stringify(data.user));

    // Connect to WebSocket
    socketClient.connect(data.token);

    console.log('✅ Registration successful:', data.user.nickname);
    return data.user;
  },

  async fetchProfile(): Promise<User> {
    const response = await fetchAPI('/auth/profile');

    if (!response.ok) {
      // Clear invalid token
      localStorage.removeItem(STORAGE.token);
      localStorage.removeItem(STORAGE.currentUser);
      throw new Error('Not authenticated. Please log in.');
    }

    const user = await response.json();

    // Update cached user
    localStorage.setItem(STORAGE.currentUser, JSON.stringify(user));

    // Ensure WebSocket is connected
    const token = getToken();
    if (token) {
      socketClient.connect(token);
    }

    return user;
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<User> {
    const response = await fetchAPI('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Profile update failed');
    }

    const user = await response.json();

    // Update cached user
    localStorage.setItem(STORAGE.currentUser, JSON.stringify(user));

    console.log('✅ Profile updated');
    return user;
  },

  async logout(): Promise<void> {
    // Disconnect WebSocket
    socketClient.disconnect();

    // Clear storage
    localStorage.removeItem(STORAGE.token);
    localStorage.removeItem(STORAGE.currentUser);

    console.log('✅ Logged out');
  },

  reconnectSocket(token: string): void {
    const socket = socketClient.connect(token);
    if (socket.connected) {
      console.log('✅ Socket reconnected from storage');
    } else {
      console.log('⏳ Socket reconnecting...');
    }
  },
};

// ===== STATS API =====
const statsApi = {
  async fetchSnapshot(): Promise<UserStatsSnapshot> {
    const response = await fetchAPI('/stats/snapshot');

    if (!response.ok) {
      throw new Error('Failed to fetch stats');
    }

    const stats = await response.json();
    console.log('✅ Stats fetched:', stats);
    return stats;
  },

  async fetchHistory(): Promise<GameHistoryEntry[]> {
    const response = await fetchAPI('/stats/history?limit=50');

    if (!response.ok) {
      throw new Error('Failed to fetch history');
    }

    const history = await response.json();
    console.log(`✅ Fetched ${history.length} games`);
    return history;
  },
};

// ===== LOBBY API =====
const lobbyApi = {
  async quickPlay(payload: QuickPlayRequest): Promise<MatchmakingTicket> {
    const response = await fetchAPI('/lobby/quick-play', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to join queue');
    }

    const ticket = await response.json();
    console.log('✅ Joined matchmaking queue:', ticket);
    return ticket;
  },

  async createGame(payload: CreateGamePayload): Promise<MatchState> {
    const response = await fetchAPI('/lobby/create-game', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create game');
    }

    return response.json();
  },

  async fetchTemplates(): Promise<GameTemplate[]> {
    const response = await fetchAPI('/lobby/templates');

    if (!response.ok) {
      throw new Error('Failed to fetch templates');
    }

    const templates = await response.json();
    console.log('✅ Fetched templates:', templates.length);
    return templates;
  },

  async leaderboard(): Promise<LeaderboardEntry[]> {
    const response = await fetchAPI('/lobby/leaderboard?limit=100');

    if (!response.ok) {
      throw new Error('Failed to fetch leaderboard');
    }

    const leaderboard = await response.json();
    console.log('✅ Fetched leaderboard:', leaderboard.length);
    return leaderboard;
  },

  async fetchLobbies(): Promise<Lobby[]> {
    const response = await fetchAPI('/lobby/lobbies');

    if (!response.ok) {
      throw new Error('Failed to fetch lobbies');
    }

    return response.json();
  },

  async getLobby(lobbyId: string): Promise<Lobby> {
    const response = await fetchAPI(`/lobby/lobbies/${lobbyId}`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Lobby not found');
    }

    return response.json();
  },

  async joinLobby(lobbyId: string, password?: string): Promise<Lobby> {
    const response = await fetchAPI(`/lobby/lobbies/${lobbyId}/join`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to join lobby');
    }

    return response.json();
  },

  async leaveLobby(lobbyId: string): Promise<void> {
    const response = await fetchAPI(`/lobby/lobbies/${lobbyId}/leave`, {
      method: 'POST',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to leave lobby');
    }
  },

  async updatePassword(lobbyId: string, password: string | null): Promise<{ hasPassword: boolean }> {
    const response = await fetchAPI(`/lobby/lobbies/${lobbyId}/password`, {
      method: 'PATCH',
      body: JSON.stringify({ password }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update password');
    }

    return response.json();
  },

  async updateName(lobbyId: string, name: string): Promise<{ lobby: Lobby }> {
    const response = await fetchAPI(`/lobby/lobbies/${lobbyId}/name`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update name');
    }

    return response.json();
  },
};

// ===== MATCH API =====
const matchApi = {
  async fetchState(matchId: string): Promise<MatchState> {
    const response = await fetchAPI(`/match/${matchId}/state`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch match state');
    }

    return response.json();
  },

  async placeFleet(matchId: string, payload: PlaceFleetPayload): Promise<void> {
    // Use WebSocket for real-time
    socketClient.placeFleet(matchId, payload.layout);
  },

  async fire(payload: FireShotPayload): Promise<MatchState> {
    // Use WebSocket for real-time
    socketClient.fireShot(payload.matchId, payload.coordinates);

    // Return current state (will be updated via WebSocket)
    return this.fetchState(payload.matchId);
  },

  async sendChat(payload: SendChatPayload): Promise<ChatMessage> {
    // Use WebSocket for real-time
    socketClient.sendChat(payload.matchId, payload.message);

    // Return a placeholder (actual message will come via WebSocket)
    return {
      id: 'temp',
      sender: 'self',
      sentAt: new Date().toISOString(),
      body: payload.message,
    };
  },

  subscribe(matchId: string, callback: (state: MatchState) => void): () => void {
    console.log('📡 Subscribing to match:', matchId);

    // Join match room via WebSocket
    socketClient.joinMatch(matchId, callback);

    // Return unsubscribe function
    return () => {
      console.log('📡 Unsubscribing from match:', matchId);
      socketClient.leaveMatch(matchId);
    };
  },
};

// ===== EXPORT =====
export const api: ApiShape = {
  auth: authApi,
  stats: statsApi,
  lobby: lobbyApi,
  match: matchApi,
};

// Export socket client for direct access if needed
export { socketClient };
