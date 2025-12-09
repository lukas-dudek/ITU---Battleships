import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { gameEngine } from '../services/gameEngine.js';

const router = Router();

// Get match state
router.get('/:matchId/state', authenticateToken, (req: AuthRequest, res: Response) => {
    try {
        const { matchId } = req.params;
        const userId = req.userId!;

        const state = gameEngine.getMatchState(matchId, userId);

        if (!state) {
            res.status(404).json({ error: 'Match not found' });
            return;
        }

        res.json(state);
    } catch (error) {
        console.error('Match state fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
