import { io, Socket } from 'socket.io-client';
import type { MatchState, ChatMessage } from '@/types/match';

const BACKEND_URL = import.meta.env.VITE_WS_URL || 'http://localhost:3000';

class SocketClient {
    private socket: Socket | null = null;
    private matchCallbacks: Map<string, (state: MatchState) => void> = new Map();

    connect(token: string): Socket {
        if (this.socket?.connected) {
            return this.socket;
        }

        this.socket = io(BACKEND_URL, {
            auth: { token }
        });

        this.socket.on('connect', () => {
            console.log('✅ Connected to game server');
        });

        this.socket.on('disconnect', () => {
            console.log('❌ Disconnected from game server');
        });

        this.socket.on('match-update', (state: MatchState) => {
            console.log('📥 Socket received match-update:', state.id, 'Turn:', state.currentTurn, 'Status:', state.status, 'OppReady:', state.opponentReady);
            const callback = this.matchCallbacks.get(state.id);
            if (callback) {
                callback(state);
            } else {
                console.warn('⚠️ No callback registered for match:', state.id);
            }
        });

        return this.socket;
    }

    disconnect(): void {
        this.socket?.disconnect();
        this.socket = null;
    }

    joinMatch(matchId: string, callback: (state: MatchState) => void): void {
        this.matchCallbacks.set(matchId, callback);
        this.socket?.emit('join-match', { matchId });
    }

    leaveMatch(matchId: string): void {
        this.matchCallbacks.delete(matchId);
        this.socket?.emit('leave-match', { matchId });
    }

    placeFleet(
        matchId: string,
        layout: Array<{
            id: string;
            start: { x: number; y: number };
            orientation: 'horizontal' | 'vertical';
            size: number;
        }>
    ): void {
        this.socket?.emit('place-fleet', { matchId, layout });
    }

    fireShot(matchId: string, coordinates: { x: number; y: number }): void {
        this.socket?.emit('fire-shot', { matchId, coordinates });
    }

    sendChat(matchId: string, message: string): void {
        this.socket?.emit('send-chat', { matchId, message });
    }

    // Match events
    onMatchFound(callback: (data: { matchId: string }) => void): void {
        this.socket?.on('match-found', callback);
    }

    onShotResult(callback: (result: any) => void): void {
        this.socket?.on('shot-result', callback);
    }

    onChatMessage(callback: (message: ChatMessage) => void): void {
        this.socket?.on('chat-message', callback);
    }

    onGameOver(callback: (data: { winnerId: string }) => void): void {
        this.socket?.on('game-over', callback);
    }

    onFleetPlaced(callback: (data: { success: boolean; error?: string }) => void): void {
        this.socket?.on('fleet-placed', callback);
    }

    // ===== LOBBY METHODS =====

    joinLobby(lobbyId: string): void {
        this.socket?.emit('join-lobby', { lobbyId });
    }

    leaveLobby(lobbyId: string): void {
        this.socket?.emit('leave-lobby', { lobbyId });
    }

    requestLobbies(): void {
        this.socket?.emit('get-lobbies');
    }

    updateLobbyName(lobbyId: string, name: string): void {
        this.socket?.emit('update-lobby-name', { lobbyId, name });
    }

    onLobbiesUpdated(callback: (lobbies: any[]) => void): void {
        this.socket?.on('lobbies-updated', callback);
    }

    onLobbyUpdate(callback: (lobby: any) => void): void {
        this.socket?.on('lobby-update', callback);
    }

    onPlayerJoined(callback: (data: { lobbyId: string; playerId: string }) => void): void {
        this.socket?.on('player-joined', callback);
    }

    onGameStarting(callback: (data: { matchId: string; lobbyId: string }) => void): void {
        // Remove any existing listeners first to prevent duplicates
        this.socket?.off('game-starting');
        this.socket?.on('game-starting', callback);
    }

    setReady(lobbyId: string, ready: boolean): void {
        this.socket?.emit('player-ready', { lobbyId, ready });
    }

    requestLeaveLobby(lobbyId: string): void {
        this.socket?.emit('leave-lobby-request', { lobbyId });
    }

    onLobbyDeleted(callback: (data: { lobbyId: string }) => void): void {
        this.socket?.off('lobby-deleted');
        this.socket?.on('lobby-deleted', callback);
    }

    getSocket(): Socket | null {
        return this.socket;
    }
}

export const socketClient = new SocketClient();
