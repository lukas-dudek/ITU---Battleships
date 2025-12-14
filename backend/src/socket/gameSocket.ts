import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { gameEngine } from '../services/gameEngine.js';
import { matchmakingService } from '../services/matchmaking.js';
import { lobbyService } from '../services/lobbyService.js';
import type { PlaceFleetPayload } from '../types/index.js';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';

interface AuthenticatedSocket extends Socket {
    userId?: string;
}

let ioInstance: SocketIOServer | null = null;

// Turn Timer Management
const turnTimers = new Map<string, NodeJS.Timeout>();

const clearTurnTimer = (gameId: string) => {
    if (turnTimers.has(gameId)) {
        clearTimeout(turnTimers.get(gameId)!);
        turnTimers.delete(gameId);
    }
};

const startTurnTimer = (gameId: string) => {
    clearTurnTimer(gameId);

    const game = gameEngine.getGame(gameId);
    if (!game || game.status !== 'in-progress') return;

    if (!ioInstance) return;

    // Add 1 second grace period to account for network latency
    const durationMs = (game.timePerTurn * 1000) + 1000;

    const timer = setTimeout(() => {
        console.log(`⏰ Timer expired for game ${gameId}`);
        const result = gameEngine.switchTurn(gameId);

        if (result.success && ioInstance) {
            // Notify players of forced turn switch
            const player1State = gameEngine.getMatchState(gameId, game.player1Id);
            const player2State = gameEngine.getMatchState(gameId, game.player2Id);
            
            ioInstance.to(game.player1Id).emit('match-update', player1State);
            ioInstance.to(game.player2Id).emit('match-update', player2State);
            
            // Restart timer for next player
            startTurnTimer(gameId);
        }
    }, durationMs);

    turnTimers.set(gameId, timer);
};

// Broadcast lobby list updates to all connected clients
export function broadcastLobbiesUpdate() {
    if (ioInstance) {
        const lobbies = lobbyService.getPublicLobbies();
        ioInstance.emit('lobbies-updated', lobbies);
    }
}

export function setupGameSocket(io: SocketIOServer) {
    ioInstance = io;

    // Authentication middleware for socket connections
    io.use((socket: AuthenticatedSocket, next) => {
        const token = socket.handshake.auth.token;

        if (!token) {
            return next(new Error('Authentication required'));
        }

        try {
            const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
            socket.userId = decoded.userId;
            next();
        } catch (error) {
            next(new Error('Invalid token'));
        }
    });

    // Set up lobby service callback for player joined
    lobbyService.setOnPlayerJoined((lobbyId, playerId) => {
        // Notify everyone in the lobby room
        io.to(`lobby:${lobbyId}`).emit('player-joined', { lobbyId, playerId });

        // Get updated lobby state and broadcast
        const lobby = lobbyService.getLobby(lobbyId);
        if (lobby) {
            io.to(`lobby:${lobbyId}`).emit('lobby-update', lobby);
        }

        // Broadcast updated lobby list to all clients
        broadcastLobbiesUpdate();
    });

    // Handle matchmaking matches
    matchmakingService.onMatchFound((player1, player2) => {
        // Create game
        const gameId = gameEngine.createGame(
            player1.variant === 'standard' ? 'standard' :
                player1.variant === 'short' ? 'short' : 'supershort',
            player1.userId,
            player2.userId
        );

        // Notify both players
        io.to(player1.userId).emit('match-found', { matchId: gameId });
        io.to(player2.userId).emit('match-found', { matchId: gameId });

        console.log(`🎮 Match created: ${gameId} for ${player1.userId} vs ${player2.userId}`);
    });

    io.on('connection', (socket: AuthenticatedSocket) => {
        const userId = socket.userId!;
        console.log(`✅ User connected: ${userId}`);

        // Join user's personal room for direct messages/notifications
        socket.join(userId);

        // ===== LOBBY EVENTS =====

        // Join a lobby room (for real-time updates)
        socket.on('join-lobby', (data: { lobbyId: string }) => {
            const { lobbyId } = data;
            socket.join(`lobby:${lobbyId}`);

            const lobby = lobbyService.getLobby(lobbyId);
            if (lobby) {
                socket.emit('lobby-update', lobby);
            }

            console.log(`👤 User ${userId} joined lobby room ${lobbyId}`);
        });

        // Leave lobby room
        socket.on('leave-lobby', (data: { lobbyId: string }) => {
            const { lobbyId } = data;
            socket.leave(`lobby:${lobbyId}`);
            console.log(`👋 User ${userId} left lobby room ${lobbyId}`);
        });

        // Request current lobbies list
        socket.on('get-lobbies', () => {
            const lobbies = lobbyService.getPublicLobbies();
            socket.emit('lobbies-updated', lobbies);
        });

        // Update lobby name (creator only)
        socket.on('update-lobby-name', (data: { lobbyId: string; name: string }) => {
            const { lobbyId, name } = data;
            const success = lobbyService.updateName(lobbyId, userId, name);

            if (success) {
                const lobby = lobbyService.getLobby(lobbyId);
                if (lobby) {
                    // Broadcast to all players in the lobby
                    io.to(`lobby:${lobbyId}`).emit('lobby-update', lobby);
                }
                // Update lobby browser for all users
                broadcastLobbiesUpdate();
                console.log(`📝 User ${userId} renamed lobby ${lobbyId} to: ${name}`);
            }
        });

        // Player ready state toggle
        socket.on('player-ready', (data: { lobbyId: string; ready: boolean }) => {
            const { lobbyId, ready } = data;
            const success = lobbyService.setReady(lobbyId, userId, ready);

            if (success) {
                const lobby = lobbyService.getLobby(lobbyId);
                if (lobby) {
                    // Broadcast updated lobby state to all players
                    io.to(`lobby:${lobbyId}`).emit('lobby-update', lobby);

                    // Check if both players are ready to start the game
                    if (lobbyService.areAllPlayersReady(lobbyId)) {
                        const gameId = gameEngine.createGame(
                            lobby.templateId as 'standard' | 'short' | 'supershort',
                            lobby.players[0],
                            lobby.players[1]
                        );

                        const gameStartingPayload = {
                            matchId: gameId,
                            lobbyId
                        };

                        // Notify both players via their personal rooms (most reliable)
                        io.to(lobby.players[0]).emit('game-starting', gameStartingPayload);
                        io.to(lobby.players[1]).emit('game-starting', gameStartingPayload);

                        // Also emit to lobby room for good measure
                        io.to(`lobby:${lobbyId}`).emit('game-starting', gameStartingPayload);

                        lobbyService.startLobby(lobbyId);
                        broadcastLobbiesUpdate();
                        console.log(`🎮 Game ${gameId} started from lobby ${lobbyId} - both players ready!`);
                    }
                }
            }
        });

        // Leave lobby request (with proper cleanup)
        socket.on('leave-lobby-request', (data: { lobbyId: string }) => {
            const { lobbyId } = data;
            const result = lobbyService.leaveLobby(lobbyId, userId);

            if (result.success) {
                if (result.lobbyDeleted) {
                    // Lobby was deleted - notify remaining sockets in room
                    io.to(`lobby:${lobbyId}`).emit('lobby-deleted', { lobbyId });
                } else {
                    // Lobby still exists - send updated state
                    const lobby = lobbyService.getLobby(lobbyId);
                    if (lobby) {
                        io.to(`lobby:${lobbyId}`).emit('lobby-update', lobby);
                    }
                }
                // Update lobby browser for all users
                broadcastLobbiesUpdate();
            }
        });

        // ===== MATCH EVENTS =====

        // Join a match room
        socket.on('join-match', (data: { matchId: string }) => {
            const { matchId } = data;
            socket.join(matchId);

            // Send current match state
            const state = gameEngine.getMatchState(matchId, userId);
            if (state) {
                socket.emit('match-update', state);
            }

            console.log(`👤 User ${userId} joined match ${matchId}`);
        });

        // Place fleet
        socket.on('place-fleet', (data: { matchId: string; layout: PlaceFleetPayload['layout'] }) => {
            const { matchId, layout } = data;
            console.log(`🚢 Place fleet request: matchId=${matchId}, userId=${userId}, ships=${layout.length}`);

            const result = gameEngine.placeFleet(matchId, userId, layout);
            console.log(`🚢 Place fleet result:`, result);

            if (result.success) {
                // Notify both players of updated state
                const game = gameEngine.getGame(matchId);
                if (game) {
                    const player1State = gameEngine.getMatchState(matchId, game.player1Id);
                    const player2State = gameEngine.getMatchState(matchId, game.player2Id);
                    console.log(`🚢 Game status after fleet: ${game.status}`);

                    io.to(game.player1Id).emit('match-update', player1State);
                    io.to(game.player2Id).emit('match-update', player2State);

                    // Start turn timer if game just started
                    if (game.status === 'in-progress') {
                        startTurnTimer(matchId);
                    }
                }

                socket.emit('fleet-placed', { success: true });
            } else {
                console.log(`❌ Fleet placement failed: ${result.error}`);
                socket.emit('fleet-placed', { success: false, error: result.error });
            }
        });

        // Fire shot
        socket.on('fire-shot', (data: { matchId: string; coordinates: { x: number; y: number } }) => {
            const { matchId, coordinates } = data;

            const result = gameEngine.fireShot(matchId, userId, coordinates);

            if (result.success) {
                // Notify both players of updated state
                const game = gameEngine.getGame(matchId);
                if (game) {
                    const player1State = gameEngine.getMatchState(matchId, game.player1Id);
                    const player2State = gameEngine.getMatchState(matchId, game.player2Id);

                    io.to(game.player1Id).emit('match-update', player1State);
                    io.to(game.player2Id).emit('match-update', player2State);

                    // Emit shot result to the shooter
                    socket.emit('shot-result', {
                        hit: result.hit,
                        sunk: result.sunk,
                        shipId: result.shipId,
                        gameOver: result.gameOver,
                        winnerId: result.winnerId
                    });

                    if (result.gameOver) {
                        console.log(`🏆 Game over! Winner: ${result.winnerId}`);
                        clearTurnTimer(matchId); // Stop timer
                        // Emit to both players' personal rooms
                        io.to(game.player1Id).emit('game-over', { winnerId: result.winnerId });
                        io.to(game.player2Id).emit('game-over', { winnerId: result.winnerId });
                    } else {
                        // Reset timer for next turn (or same player if hit)
                        startTurnTimer(matchId);
                    }
                }
            } else {
                socket.emit('shot-result', { success: false, error: result.error });
            }
        });

        // Send chat message
        socket.on('send-chat', (data: { matchId: string; message: string }) => {
            const { matchId, message } = data;

            const chatMessage = gameEngine.addChatMessage(matchId, userId, message);

            if (chatMessage) {
                const game = gameEngine.getGame(matchId);
                if (game) {
                    // Emit personalized message to each player
                    const senderMessage = {
                        id: chatMessage.id,
                        sender: 'self' as const,
                        sentAt: chatMessage.sentAt,
                        body: chatMessage.body
                    };
                    const receiverMessage = {
                        id: chatMessage.id,
                        sender: 'opponent' as const,
                        sentAt: chatMessage.sentAt,
                        body: chatMessage.body
                    };

                    // Send to sender
                    socket.emit('chat-message', senderMessage);

                    // Send to opponent
                    const opponentId = userId === game.player1Id ? game.player2Id : game.player1Id;
                    io.to(opponentId).emit('chat-message', receiverMessage);
                    
                    console.log(`💬 Chat message from ${userId} to ${opponentId}: "${message}"`);
                }
            }
        });

        // Leave match
        socket.on('leave-match', (data: { matchId: string }) => {
            const { matchId } = data;
            socket.leave(matchId);
            console.log(`👋 User ${userId} left match ${matchId}`);
            // Note: We does NOT stop timer on leave, enabling reconnect
        });

        // Disconnect
        socket.on('disconnect', () => {
            console.log(`🔌 User disconnected: ${userId}`);
        });
    });

    console.log('✅ WebSocket handlers initialized');
}
