import { Router, Response } from 'express';
import { queries } from '../db/database.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { matchmakingService } from '../services/matchmaking.js';
import { lobbyService } from '../services/lobbyService.js';
import { broadcastLobbiesUpdate } from '../socket/gameSocket.js';
import type {
    QuickPlayRequest,
    GameTemplate,
    LeaderboardEntry
} from '../types/index.js';

const router = Router();

// Quick play matchmaking
router.post('/quick-play', authenticateToken, (req: AuthRequest, res: Response) => {
    try {
        const { variant, ranked, allowGuests } = req.body as QuickPlayRequest;
        const userId = req.userId!;

        // Get user's current ELO
        const user: any = queries.getUserById.get(userId);
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }

        // Add to matchmaking queue
        const ticket = matchmakingService.addToQueue(
            userId,
            variant,
            ranked,
            user.elo,
            allowGuests,
            !!user.is_guest
        );

        res.json(ticket);
    } catch (error) {
        console.error('Quick play error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Cancel matchmaking
router.delete('/quick-play/:ticketId', authenticateToken, (req: AuthRequest, res: Response) => {
    try {
        const { ticketId } = req.params;
        const removed = matchmakingService.removeFromQueue(ticketId);

        if (removed) {
            res.json({ message: 'Removed from queue' });
        } else {
            res.status(404).json({ error: 'Ticket not found' });
        }
    } catch (error) {
        console.error('Cancel matchmaking error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get game templates
router.get('/templates', (_req, res: Response) => {
    try {
        const templates: any[] = queries.getAllTemplates.all() as any[];

        const result: GameTemplate[] = templates.map(t => ({
            id: t.id,
            name: t.name,
            boardSize: t.board_size,
            timePerTurnSeconds: t.time_per_turn_seconds,
            description: t.description
        }));

        res.json(result);
    } catch (error) {
        console.error('Templates fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get leaderboard
router.get('/leaderboard', (_req, res: Response) => {
    try {
        const limit = parseInt(_req.query.limit as string) || 100;
        const results: any[] = queries.getLeaderboard.all(limit) as any[];

        const leaderboard: LeaderboardEntry[] = results.map((entry, index) => {
            const winRate = entry.games_played > 0
                ? Math.round((entry.wins / entry.games_played) * 100)
                : 0;

            return {
                position: index + 1,
                nickname: entry.nickname,
                elo: entry.elo,
                winRate,
                streak: 0
            };
        });

        res.json(leaderboard);
    } catch (error) {
        console.error('Leaderboard fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ============= LOBBY ENDPOINTS =============

// Get all public lobbies
router.get('/lobbies', (_req, res: Response) => {
    try {
        const lobbies = lobbyService.getPublicLobbies();
        res.json(lobbies);
    } catch (error) {
        console.error('Get lobbies error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get specific lobby (with password for creator)
router.get('/lobbies/:lobbyId', authenticateToken, (req: AuthRequest, res: Response) => {
    try {
        const { lobbyId } = req.params;
        const userId = req.userId!;
        const lobby = lobbyService.getLobby(lobbyId);

        if (!lobby) {
            res.status(404).json({ error: 'Lobby not found' });
            return;
        }

        // Only show password to the creator
        if (lobby.creatorId === userId) {
            res.json({ ...lobby, hasPassword: !!lobby.password });
        } else {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { password, ...lobbyWithoutPassword } = lobby;
            res.json({ ...lobbyWithoutPassword, hasPassword: !!password });
        }
    } catch (error) {
        console.error('Get lobby error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Create a lobby
router.post('/create-game', authenticateToken, (req: AuthRequest, res: Response) => {
    try {
        const { templateId, inviteOnly, password } = req.body;
        const userId = req.userId!;

        // Get user info
        const user: any = queries.getUserById.get(userId);
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }

        // Get template if provided
        let boardSize = 10;
        let timePerTurn = 30;

        if (templateId) {
            const template: any = queries.getAllTemplates.all().find((t: any) => t.id === templateId);
            if (template) {
                boardSize = template.board_size;
                timePerTurn = template.time_per_turn_seconds;
            }
        }

        // Create lobby
        const lobby = lobbyService.createLobby(
            userId,
            user.nickname,
            templateId || 'standard',
            boardSize,
            timePerTurn,
            inviteOnly || false,
            password
        );

        // Broadcast updated lobby list
        broadcastLobbiesUpdate();

        // Return match-like state for compatibility
        res.json({
            id: lobby.id,
            status: 'waiting',
            boardSize: lobby.boardSize,
            timerSeconds: lobby.timePerTurnSeconds,
            currentTurn: null,
            ownBoard: null,
            opponentBoard: null,
            fleet: null,
            chatEnabled: true,
            lobby // Include full lobby data with password for creator
        });
    } catch (error) {
        console.error('Create game error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Join a lobby
router.post('/lobbies/:lobbyId/join', authenticateToken, (req: AuthRequest, res: Response) => {
    try {
        const { lobbyId } = req.params;
        const { password } = req.body;
        const userId = req.userId!;

        // Debug logging
        const lobby = lobbyService.getLobby(lobbyId);
        console.log(`🔑 Join attempt: lobbyId=${lobbyId}, userId=${userId}`);
        console.log(`🔑 Password provided: "${password}"`);
        console.log(`🔑 Lobby password: "${lobby?.password}"`);
        console.log(`🔑 Has password: ${!!lobby?.password}`);

        const result = lobbyService.joinLobby(lobbyId, userId, password);

        if (!result.success) {
            console.log(`❌ Join failed: ${result.error}`);
            res.status(400).json({ error: result.error });
            return;
        }

        console.log(`✅ Join success!`);
        res.json(result.lobby);
    } catch (error) {
        console.error('Join lobby error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Leave a lobby
router.post('/lobbies/:lobbyId/leave', authenticateToken, (req: AuthRequest, res: Response) => {
    try {
        const { lobbyId } = req.params;
        const userId = req.userId!;

        const result = lobbyService.leaveLobby(lobbyId, userId);

        if (!result.success) {
            res.status(404).json({ error: 'Not in this lobby' });
            return;
        }

        // Broadcast updated lobbies
        broadcastLobbiesUpdate();

        res.json({
            message: 'Left lobby',
            lobbyDeleted: result.lobbyDeleted
        });
    } catch (error) {
        console.error('Leave lobby error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update lobby password (creator only)
router.patch('/lobbies/:lobbyId/password', authenticateToken, (req: AuthRequest, res: Response) => {
    try {
        const { lobbyId } = req.params;
        const { password } = req.body;
        const userId = req.userId!;

        const success = lobbyService.updatePassword(lobbyId, userId, password);

        if (!success) {
            res.status(403).json({ error: 'Not authorized or lobby not found' });
            return;
        }

        // Broadcast updated lobbies
        const lobby = lobbyService.getLobby(lobbyId);
        res.json({
            message: 'Password updated',
            hasPassword: !!password,
            lobby
        });
    } catch (error) {
        console.error('Update password error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update lobby name (creator only)
router.patch('/lobbies/:lobbyId/name', authenticateToken, (req: AuthRequest, res: Response) => {
    try {
        const { lobbyId } = req.params;
        const { name } = req.body;
        const userId = req.userId!;

        if (!name || typeof name !== 'string') {
            res.status(400).json({ error: 'Name is required' });
            return;
        }

        const success = lobbyService.updateName(lobbyId, userId, name);

        if (!success) {
            res.status(403).json({ error: 'Not authorized or lobby not found' });
            return;
        }

        const lobby = lobbyService.getLobby(lobbyId);
        broadcastLobbiesUpdate();
        res.json({ message: 'Name updated', lobby });
    } catch (error) {
        console.error('Update name error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
