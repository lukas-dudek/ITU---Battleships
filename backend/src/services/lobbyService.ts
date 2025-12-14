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
    readyPlayers: string[]; // user IDs of players who are ready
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
            players: [creatorId],
            readyPlayers: []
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
    leaveLobby(lobbyId: string, playerId: string): { success: boolean; lobbyDeleted: boolean } {
        const lobby = this.lobbies.get(lobbyId);
        if (!lobby) return { success: false, lobbyDeleted: false };

        const index = lobby.players.indexOf(playerId);
        if (index === -1) return { success: false, lobbyDeleted: false };

        lobby.players.splice(index, 1);

        // Remove from ready players
        const readyIndex = lobby.readyPlayers.indexOf(playerId);
        if (readyIndex !== -1) {
            lobby.readyPlayers.splice(readyIndex, 1);
        }

        // Delete lobby if empty OR if creator leaves
        if (lobby.players.length === 0 || playerId === lobby.creatorId) {
            this.lobbies.delete(lobbyId);
            console.log(`🏠 Lobby ${lobbyId} deleted (${lobby.players.length === 0 ? 'empty' : 'creator left'})`);
            return { success: true, lobbyDeleted: true };
        }

        // Reset status to waiting since we now have only 1 player
        lobby.status = 'waiting';
        return { success: true, lobbyDeleted: false };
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

    // Set player ready state
    setReady(lobbyId: string, playerId: string, ready: boolean): boolean {
        const lobby = this.lobbies.get(lobbyId);
        if (!lobby || !lobby.players.includes(playerId)) return false;

        if (ready && !lobby.readyPlayers.includes(playerId)) {
            lobby.readyPlayers.push(playerId);
            console.log(`✅ Player ${playerId} is ready in lobby ${lobbyId}`);
        } else if (!ready) {
            const index = lobby.readyPlayers.indexOf(playerId);
            if (index !== -1) {
                lobby.readyPlayers.splice(index, 1);
                console.log(`⏸️ Player ${playerId} is not ready in lobby ${lobbyId}`);
            }
        }
        return true;
    }

    // Check if all players are ready (requires 2 players, both ready)
    areAllPlayersReady(lobbyId: string): boolean {
        const lobby = this.lobbies.get(lobbyId);
        if (!lobby || lobby.players.length !== 2) return false;
        return lobby.readyPlayers.length === 2;
    }

    // Update lobby name (creator only)
    updateName(lobbyId: string, creatorId: string, newName: string): boolean {
        const lobby = this.lobbies.get(lobbyId);
        if (!lobby || lobby.creatorId !== creatorId) return false;

        lobby.name = newName.trim() || `${lobby.creatorName}'s Game`;
        console.log(`📝 Lobby ${lobbyId} name updated to: ${lobby.name}`);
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
