import { randomUUID } from 'crypto';

export interface Lobby {
    id: string;
    name: string;
    creatorId: string;
    creatorName: string;
    templateId: string;
    boardSize: number;
    timePerTurnSeconds: number;
    inviteOnly: boolean;
    password?: string;
    createdAt: number;
    status: 'waiting' | 'full' | 'started';
    players: string[]; // user IDs
}

class LobbyService {
    private lobbies: Map<string, Lobby> = new Map();
    private onPlayerJoined: ((lobbyId: string, playerId: string) => void) | null = null;

    // Set callback for when player joins
    setOnPlayerJoined(callback: (lobbyId: string, playerId: string) => void) {
        this.onPlayerJoined = callback;
    }

    // Create a new lobby
    createLobby(
        creatorId: string,
        creatorName: string,
        templateId: string,
        boardSize: number = 10,
        timePerTurnSeconds: number = 30,
        inviteOnly: boolean = false,
        password?: string
    ): Lobby {
        const lobbyId = randomUUID();

        const lobby: Lobby = {
            id: lobbyId,
            name: `${creatorName}'s Game`,
            creatorId,
            creatorName,
            templateId,
            boardSize,
            timePerTurnSeconds,
            inviteOnly,
            password,
            createdAt: Date.now(),
            status: 'waiting',
            players: [creatorId]
        };

        this.lobbies.set(lobbyId, lobby);
        console.log(`🏠 Lobby created: ${lobbyId} by ${creatorName}`);

        return lobby;
    }

    // Join a lobby
    joinLobby(lobbyId: string, playerId: string, password?: string): { success: boolean; error?: string; lobby?: Lobby } {
        const lobby = this.lobbies.get(lobbyId);

        if (!lobby) {
            return { success: false, error: 'Lobby not found' };
        }

        if (lobby.status !== 'waiting') {
            return { success: false, error: 'Lobby is no longer accepting players' };
        }

        if (lobby.players.includes(playerId)) {
            return { success: false, error: 'Already in this lobby' };
        }

        if (lobby.password && lobby.password !== password) {
            return { success: false, error: 'Invalid password' };
        }

        if (lobby.players.length >= 2) {
            return { success: false, error: 'Lobby is full' };
        }

        lobby.players.push(playerId);

        if (lobby.players.length === 2) {
            lobby.status = 'full';
        }

        console.log(`👤 Player ${playerId} joined lobby ${lobbyId}`);

        // Notify via callback
        if (this.onPlayerJoined) {
            this.onPlayerJoined(lobbyId, playerId);
        }

        return { success: true, lobby };
    }

    // Get lobby by ID
    getLobby(lobbyId: string): Lobby | undefined {
        return this.lobbies.get(lobbyId);
    }

    // Get all public lobbies (all waiting status lobbies)
    getPublicLobbies(): (Omit<Lobby, 'password'> & { hasPassword: boolean })[] {
        return Array.from(this.lobbies.values())
            .filter(lobby => lobby.status === 'waiting')
            .sort((a, b) => b.createdAt - a.createdAt)
            .map(lobby => {
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                const { password, ...rest } = lobby;
                return { ...rest, hasPassword: !!password };
            });
    }

    // Get all lobbies for a user
    getUserLobbies(userId: string): Lobby[] {
        return Array.from(this.lobbies.values())
            .filter(lobby => lobby.players.includes(userId));
    }

    // Delete a lobby
    deleteLobby(lobbyId: string): boolean {
        return this.lobbies.delete(lobbyId);
    }

    // Mark lobby as started
    startLobby(lobbyId: string): boolean {
        const lobby = this.lobbies.get(lobbyId);
        if (lobby) {
            lobby.status = 'started';
            return true;
        }
        return false;
    }

    // Leave a lobby
    leaveLobby(lobbyId: string, playerId: string): boolean {
        const lobby = this.lobbies.get(lobbyId);
        if (!lobby) return false;

        const index = lobby.players.indexOf(playerId);
        if (index === -1) return false;

        lobby.players.splice(index, 1);

        // If creator leaves, delete lobby
        if (playerId === lobby.creatorId) {
            this.lobbies.delete(lobbyId);
            console.log(`🏠 Lobby ${lobbyId} deleted (creator left)`);
        } else {
            lobby.status = 'waiting';
        }

        return true;
    }

    // Update lobby password (creator only)
    updatePassword(lobbyId: string, creatorId: string, newPassword: string | null): boolean {
        const lobby = this.lobbies.get(lobbyId);
        if (!lobby || lobby.creatorId !== creatorId) return false;

        lobby.password = newPassword || undefined;
        lobby.inviteOnly = !!newPassword;
        console.log(`🔑 Lobby ${lobbyId} password updated`);
        return true;
    }

    // Clean up old lobbies (older than 30 minutes)
    cleanupOldLobbies() {
        const thirtyMinutesAgo = Date.now() - 30 * 60 * 1000;

        for (const [lobbyId, lobby] of this.lobbies.entries()) {
            if (lobby.createdAt < thirtyMinutesAgo && lobby.status === 'waiting') {
                this.lobbies.delete(lobbyId);
                console.log(`🧹 Cleaned up old lobby: ${lobbyId}`);
            }
        }
    }
}

export const lobbyService = new LobbyService();

// Cleanup old lobbies every 5 minutes
setInterval(() => {
    lobbyService.cleanupOldLobbies();
}, 5 * 60 * 1000);
