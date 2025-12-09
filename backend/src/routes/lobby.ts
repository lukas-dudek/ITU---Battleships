import { Router, Response } from 'express';
import { queries } from '../db/database.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { matchmakingService } from '../services/matchmaking.js';
import type {
    QuickPlayRequest,
    GameTemplate,
    LeaderboardEntry,
    MatchmakingTicket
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
        const ticket = matchmakingService.addToQueue(userId, variant, ranked, user.elo);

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
router.get('/templates', (req, res: Response) => {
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
router.get('/leaderboard', (req, res: Response) => {
    try {
        const limit = parseInt(req.query.limit as string) || 100;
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
                streak: 0 // TODO: Calculate current streak if needed
            };
        });

        res.json(leaderboard);
    } catch (error) {
        console.error('Leaderboard fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Create custom game (placeholder for now)
router.post('/create-game', authenticateToken, (req: AuthRequest, res: Response) => {
    res.status(501).json({ error: 'Custom games not implemented yet' });
});

export default router;
