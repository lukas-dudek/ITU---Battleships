import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { api, socketClient } from '@/lib/api';
import type { Lobby } from '@/types/lobby';

export function LobbyBrowser() {
    const navigate = useNavigate();
    const [lobbies, setLobbies] = useState<Lobby[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [joiningId, setJoiningId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [passwords, setPasswords] = useState<Record<string, string>>({});

    // Fetch lobbies initially
    const fetchLobbies = async () => {
        try {
            const data = await api.lobby.fetchLobbies();
            setLobbies(data);
            setError(null);
        } catch (err) {
            console.warn('Failed to fetch lobbies:', err);
            setLobbies([]);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        // Initial fetch
        fetchLobbies();

        // Set up real-time listener
        const handleLobbiesUpdated = (updatedLobbies: Lobby[]) => {
            console.log('🔄 Lobbies updated in real-time:', updatedLobbies.length);
            setLobbies(updatedLobbies);
            setIsLoading(false);
        };

        socketClient.onLobbiesUpdated(handleLobbiesUpdated);

        // Request initial lobbies via WebSocket
        socketClient.requestLobbies();

        // Cleanup
        return () => {
            socketClient.getSocket()?.off('lobbies-updated', handleLobbiesUpdated);
        };
    }, []);

    const handleJoin = async (lobbyId: string, hasPassword?: boolean) => {
        setJoiningId(lobbyId);
        setError(null);

        let navigated = false;

        // Set up listener BEFORE joining so we catch the game-starting event
        const handleGameStarting = (data: { matchId: string; lobbyId: string }) => {
            if (navigated) return;
            navigated = true;
            console.log('🎮 Game starting (from join):', data);
            socketClient.getSocket()?.off('game-starting', handleGameStarting);
            navigate(`/game/${data.matchId}`, { replace: true });
        };

        socketClient.onGameStarting(handleGameStarting);

        try {
            const password = hasPassword ? passwords[lobbyId] : undefined;
            const lobby = await api.lobby.joinLobby(lobbyId, password);
            console.log('✅ Joined lobby:', lobby);

            // Check if game already started (lobby is full) - wait for game-starting event
            if (lobby.status === 'full' || lobby.status === 'started') {
                // Wait for game-starting event - it should arrive soon since we just made the lobby full
                setTimeout(() => {
                    if (!navigated) {
                        // Fallback: if no event received, try to get the game from lobby
                        console.warn('⚠️ No game-starting event received, staying on lobby');
                        socketClient.getSocket()?.off('game-starting', handleGameStarting);
                        // Don't navigate to lobbyId - that would show wrong content
                        // Just wait or refresh
                        setJoiningId(null);
                    }
                }, 2000);
            } else {
                // Lobby is still waiting for players - navigate to lobby waiting room
                socketClient.getSocket()?.off('game-starting', handleGameStarting);
                navigate(`/game/${lobbyId}`);
            }
        } catch (err) {
            socketClient.getSocket()?.off('game-starting', handleGameStarting);
            setError(err instanceof Error ? err.message : 'Failed to join lobby');
            setJoiningId(null);
        }
    };

    const formatTime = (ms: number) => {
        const seconds = Math.floor((Date.now() - ms) / 1000);
        if (seconds < 60) return `${seconds}s ago`;
        const minutes = Math.floor(seconds / 60);
        return `${minutes}m ago`;
    };

    return (
        <Card
            title="Open lobbies"
            description="Join an existing game room — updates in real-time"
            actions={
                <button
                    onClick={fetchLobbies}
                    className="text-sm font-semibold text-brand-mint hover:text-brand-mint/80"
                >
                    🔄 Refresh
                </button>
            }
        >
            {isLoading ? (
                <div className="flex items-center justify-center py-8">
                    <div className="flex gap-1">
                        {[0, 1, 2].map((i) => (
                            <div
                                key={i}
                                className="h-2 w-2 animate-bounce rounded-full bg-brand-mint"
                                style={{ animationDelay: `${i * 0.15}s` }}
                            />
                        ))}
                    </div>
                </div>
            ) : lobbies.length === 0 ? (
                <div className="py-6 text-center text-slate-400">
                    <p className="text-lg">No open lobbies</p>
                    <p className="text-sm">Create your own game or use Quick Play</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {lobbies.map((lobby) => (
                        <div
                            key={lobby.id}
                            className="rounded-xl border-2 border-white/20 bg-white/5 p-4 transition-all hover:border-white/40"
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                        <span className="font-semibold text-white">{lobby.name}</span>
                                        <span className="rounded-full bg-brand-mint/20 px-2 py-0.5 text-xs text-brand-mint">
                                            {lobby.boardSize}×{lobby.boardSize}
                                        </span>
                                        {lobby.hasPassword && (
                                            <span className="rounded-full bg-orange-500/20 px-2 py-0.5 text-xs text-orange-400">
                                                🔒 Password
                                            </span>
                                        )}
                                        <span className="animate-pulse rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs text-emerald-400">
                                            ● Live
                                        </span>
                                    </div>
                                    <p className="text-sm text-slate-400">
                                        {lobby.timePerTurnSeconds}s per turn • {formatTime(lobby.createdAt)}
                                    </p>
                                </div>
                                {!lobby.hasPassword ? (
                                    <Button
                                        size="sm"
                                        onClick={() => handleJoin(lobby.id)}
                                        disabled={joiningId === lobby.id}
                                    >
                                        {joiningId === lobby.id ? 'Joining...' : 'Join'}
                                    </Button>
                                ) : (
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="password"
                                            placeholder="Password"
                                            value={passwords[lobby.id] || ''}
                                            onChange={(e) =>
                                                setPasswords((prev) => ({ ...prev, [lobby.id]: e.target.value }))
                                            }
                                            className="w-28 rounded-lg border-2 border-white/20 bg-slate-900/80 px-3 py-1.5 text-sm text-white placeholder-slate-500 focus:border-brand-mint focus:outline-none"
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' && passwords[lobby.id]) {
                                                    handleJoin(lobby.id, true);
                                                }
                                            }}
                                        />
                                        <Button
                                            size="sm"
                                            onClick={() => handleJoin(lobby.id, true)}
                                            disabled={joiningId === lobby.id || !passwords[lobby.id]}
                                        >
                                            {joiningId === lobby.id ? '...' : '→'}
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
            {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
        </Card>
    );
}
