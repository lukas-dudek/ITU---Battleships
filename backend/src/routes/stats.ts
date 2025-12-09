import { Router, Response } from 'express';
import { queries } from '../db/database.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import type { UserStatsSnapshot, GameHistoryEntry } from '../types/index.js';

const router = Router();

// Get user stats snapshot
router.get('/snapshot', authenticateToken, (req: AuthRequest, res: Response) => {
    try {
        const userId = req.userId!;

        // Get aggregated stats
        const stats: any = queries.getUserStats.get(userId, userId, userId, userId, userId, userId);

        // Get all user games for streak calculation
        const games: any[] = queries.getGamesByUser.all(userId, userId, 1000) as any[];

        // Calculate streaks
        const { bestStreak, currentStreak } = calculateStreaks(games, userId);

        const snapshot: UserStatsSnapshot = {
            gamesPlayed: stats.total_games || 0,
            gamesWon: stats.wins || 0,
            winRate: stats.total_games > 0 ? Math.round((stats.wins / stats.total_games) * 100) : 0,
            accuracy: Math.round(stats.avg_accuracy || 0),
            avgTurnsToWin: Math.round(stats.avg_turns_to_win || 0),
            shipsSunkPerGame: parseFloat((stats.avg_ships_sunk || 0).toFixed(1)),
            bestStreak,
            currentStreak
        };

        res.json(snapshot);
    } catch (error) {
        console.error('Stats fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get game history
router.get('/history', authenticateToken, (req: AuthRequest, res: Response) => {
    try {
        const userId = req.userId!;
        const limit = parseInt(req.query.limit as string) || 50;

        const games: any[] = queries.getGamesByUser.all(userId, userId, limit) as any[];

        const history: GameHistoryEntry[] = games.map(game => {
            const isPlayer1 = game.player1_id === userId;
            const opponentId = isPlayer1 ? game.player2_id : game.player1_id;

            // Get opponent info
            const opponent: any = queries.getUserById.get(opponentId);

            const shots = isPlayer1 ? game.player1_shots : game.player2_shots;
            const hits = isPlayer1 ? game.player1_hits : game.player2_hits;
            const shipsSunk = isPlayer1 ? game.player1_ships_sunk : game.player2_ships_sunk;

            return {
                id: game.id,
                userId,
                opponentName: opponent?.nickname || 'Unknown',
                result: game.winner_id === userId ? 'win' : 'loss',
                score: hits,
                accuracy: shots > 0 ? Math.round((hits / shots) * 100) : 0,
                turns: game.turns,
                shipsSunk,
                duration: game.duration_seconds,
                date: game.finished_at
            };
        });

        res.json(history);
    } catch (error) {
        console.error('History fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Helper function to calculate streaks
function calculateStreaks(games: any[], userId: string): { bestStreak: number; currentStreak: number } {
    if (games.length === 0) {
        return { bestStreak: 0, currentStreak: 0 };
    }

    let bestStreak = 0;
    let currentStreak = 0;
    let tempStreak = 0;

    // Games are already sorted by finished_at DESC
    const sortedGames = [...games].reverse(); // Oldest first for best streak calculation

    for (const game of sortedGames) {
        if (game.winner_id === userId) {
            tempStreak++;
            bestStreak = Math.max(bestStreak, tempStreak);
        } else {
            tempStreak = 0;
        }
    }

    // Calculate current streak (from most recent games)
    for (const game of games) {
        if (game.winner_id === userId) {
            currentStreak++;
        } else {
            break;
        }
    }

    return { bestStreak, currentStreak };
}

export default router;
