import { useNavigate } from 'react-router-dom';
import { useMemo } from 'react';

import { Button } from '@/components/ui/Button';
import { useGame } from '@/providers/GameProvider';
import { useAuth } from '@/providers/AuthProvider';

interface GameStats {
    shotsFired: number;
    shotsHit: number;
    accuracy: number;
    shipsSunk: number;
    shipsLost: number;
    gameDuration: string;
}

export function GameOverModal() {
    const navigate = useNavigate();
    const { gameOverData, disconnect, match } = useGame();
    const { user } = useAuth();

    // Calculate game statistics from match data
    const stats = useMemo<GameStats>(() => {
        if (!match) {
            return {
                shotsFired: 0,
                shotsHit: 0,
                accuracy: 0,
                shipsSunk: 0,
                shipsLost: 0,
                gameDuration: '0:00',
            };
        }

        // Count shots from opponent board (our shots)
        let shotsFired = 0;
        let shotsHit = 0;

        if (match.opponentBoard) {
            for (const row of match.opponentBoard) {
                for (const cell of row) {
                    if (cell.state === 'hit' || cell.state === 'sunk') {
                        shotsFired++;
                        shotsHit++;
                    } else if (cell.state === 'miss') {
                        shotsFired++;
                    }
                }
            }
        }

        // Count ships sunk (opponent's ships we sunk)
        const shipsSunk = match.fleet?.filter(s => s.sunk).length ?? 0;

        // Count our ships lost
        let shipsLost = 0;
        if (match.ownBoard) {
            const ownSunkCells = match.ownBoard.flat().filter(c => c.state === 'sunk').length;
            // Approximate ships lost based on sunk cells
            shipsLost = ownSunkCells > 0 ? Math.ceil(ownSunkCells / 3) : 0;
        }

        const accuracy = shotsFired > 0 ? Math.round((shotsHit / shotsFired) * 100) : 0;

        // Estimate game duration (if we had start time, we could calculate it)
        const gameDuration = '~5:00';

        return {
            shotsFired,
            shotsHit,
            accuracy,
            shipsSunk,
            shipsLost,
            gameDuration,
        };
    }, [match]);

    if (!gameOverData) return null;

    const isWinner = gameOverData.winnerId === user?.id;

    const handlePlayAgain = () => {
        disconnect();
        navigate('/');
    };

    const handleBackToMenu = () => {
        disconnect();
        navigate('/');
    };

    const handleViewHistory = () => {
        disconnect();
        navigate('/history');
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
            <div className="mx-4 w-full max-w-lg rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 to-slate-800 p-8 shadow-2xl">
                {/* Victory/Defeat Header */}
                <div className="text-center">
                    <div className={`mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full ${isWinner
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-red-500/20 text-red-400'
                        }`}>
                        <span className="text-4xl">{isWinner ? '🏆' : '💥'}</span>
                    </div>

                    <h2 className={`mb-2 text-3xl font-bold ${isWinner ? 'text-emerald-400' : 'text-red-400'
                        }`}>
                        {isWinner ? 'Victory!' : 'Defeat'}
                    </h2>

                    <p className="mb-6 text-slate-300">
                        {isWinner
                            ? "Congratulations! You've sunk your opponent's entire fleet!"
                            : "Your fleet has been destroyed. Better luck next time!"}
                    </p>
                </div>

                {/* Game Statistics */}
                <div className="mb-6 rounded-2xl border border-white/10 bg-white/5 p-4">
                    <h3 className="mb-4 text-center text-sm font-semibold uppercase tracking-wide text-slate-400">
                        Battle Statistics
                    </h3>
                    <div className="grid grid-cols-2 gap-4 text-center">
                        <div>
                            <p className="text-2xl font-bold text-brand-mint">{stats.shotsFired}</p>
                            <p className="text-xs text-slate-400">Shots Fired</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-brand-mint">{stats.accuracy}%</p>
                            <p className="text-xs text-slate-400">Accuracy</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-emerald-400">{stats.shipsSunk}</p>
                            <p className="text-xs text-slate-400">Ships Sunk</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-red-400">{stats.shipsLost}</p>
                            <p className="text-xs text-slate-400">Ships Lost</p>
                        </div>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col gap-3">
                    <Button onClick={handlePlayAgain} className="w-full">
                        🎮 Play Again
                    </Button>
                    <div className="flex gap-3">
                        <Button variant="secondary" onClick={handleViewHistory} className="flex-1">
                            📊 View History
                        </Button>
                        <Button variant="ghost" onClick={handleBackToMenu} className="flex-1">
                            🏠 Main Menu
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
