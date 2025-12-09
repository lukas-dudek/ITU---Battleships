import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { gameEngine } from '../services/gameEngine.js';
import { matchmakingService } from '../services/matchmaking.js';
import type { PlaceFleetPayload } from '../types/index.js';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';

interface AuthenticatedSocket extends Socket {
    userId?: string;
}

export function setupGameSocket(io: SocketIOServer) {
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
        console.log(`🔌 User connected: ${userId}`);

        // Join user's personal room for notifications
        socket.join(userId);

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

            const result = gameEngine.placeFleet(matchId, userId, layout);

            if (result.success) {
                // Notify both players of updated state
                const game = gameEngine.getGame(matchId);
                if (game) {
                    const player1State = gameEngine.getMatchState(matchId, game.player1Id);
                    const player2State = gameEngine.getMatchState(matchId, game.player2Id);

                    io.to(game.player1Id).emit('match-update', player1State);
                    io.to(game.player2Id).emit('match-update', player2State);
                }

                socket.emit('fleet-placed', { success: true });
            } else {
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

                    // Emit shot result
                    socket.emit('shot-result', {
                        hit: result.hit,
                        sunk: result.sunk,
                        shipId: result.shipId,
                        gameOver: result.gameOver,
                        winnerId: result.winnerId
                    });

                    if (result.gameOver) {
                        io.to(matchId).emit('game-over', { winnerId: result.winnerId });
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
                // Broadcast to all players in the match
                io.to(matchId).emit('chat-message', chatMessage);
            }
        });

        // Leave match
        socket.on('leave-match', (data: { matchId: string }) => {
            const { matchId } = data;
            socket.leave(matchId);
            console.log(`👋 User ${userId} left match ${matchId}`);
        });

        // Disconnect
        socket.on('disconnect', () => {
            console.log(`🔌 User disconnected: ${userId}`);
        });
    });

    console.log('✅ WebSocket handlers initialized');
}
