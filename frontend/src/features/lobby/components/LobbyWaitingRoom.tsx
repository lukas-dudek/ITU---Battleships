import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { api, socketClient } from '@/lib/api';
import { useAuth } from '@/providers/AuthProvider';
import { EditableLobbyName } from './EditableLobbyName';
import type { Lobby } from '@/types/lobby';

interface LobbyWaitingRoomProps {
    lobbyId: string;
}

export function LobbyWaitingRoom({ lobbyId }: LobbyWaitingRoomProps) {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [lobby, setLobby] = useState<Lobby | null>(null);
    const [copied, setCopied] = useState(false);
    const [waitingSeconds, setWaitingSeconds] = useState(0);
    const [password, setPassword] = useState('');
    const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

    // Fetch lobby info and listen for updates
    useEffect(() => {

        const fetchLobby = async () => {
            try {
                const data = await api.lobby.getLobby(lobbyId);
                setLobby(data);
                // Initialize password field with lobby password (only for creator)
                if (data.password) {
                    setPassword(data.password);
                }
            } catch (err) {
                console.warn('Failed to fetch lobby:', err);
            }
        };

        fetchLobby();

        // Listen for lobby updates
        const handleLobbyUpdate = (updatedLobby: Lobby) => {
            if (updatedLobby.id === lobbyId) {
                setLobby(updatedLobby);
            }
        };

        // Listen for game starting
        const handleGameStarting = (data: { matchId: string; lobbyId: string }) => {
            if (data.lobbyId === lobbyId) {
                navigate(`/game/${data.matchId}`, { replace: true });
            }
        };

        // Listen for lobby deletion
        const handleLobbyDeleted = (data: { lobbyId: string }) => {
            if (data.lobbyId === lobbyId) {
                navigate('/', { replace: true });
            }
        };

        socketClient.joinLobby(lobbyId);
        socketClient.onLobbyUpdate(handleLobbyUpdate);
        socketClient.onGameStarting(handleGameStarting);
        socketClient.onLobbyDeleted(handleLobbyDeleted);

        return () => {
            socketClient.leaveLobby(lobbyId);
            socketClient.getSocket()?.off('lobby-update', handleLobbyUpdate);
            socketClient.getSocket()?.off('game-starting', handleGameStarting);
            socketClient.getSocket()?.off('lobby-deleted', handleLobbyDeleted);
            // NOTE: Don't call leaveLobby API here - only call it when user explicitly leaves
            // Otherwise lobby gets deleted on every component remount
        };
    }, [lobbyId, navigate]);

    // Waiting timer
    useEffect(() => {
        const interval = setInterval(() => {
            setWaitingSeconds((prev) => prev + 1);
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    const handleCopyLink = () => {
        const link = `${window.location.origin}/game/${lobbyId}`;
        navigator.clipboard.writeText(link);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleLeaveLobby = () => {
        socketClient.requestLeaveLobby(lobbyId);
        navigate('/');
    };

    const handleToggleReady = () => {
        const currentlyReady = lobby?.readyPlayers?.includes(user?.id || '') || false;
        socketClient.setReady(lobbyId, !currentlyReady);
    };

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const handlePasswordUpdate = async () => {
        setIsUpdatingPassword(true);
        try {
            await api.lobby.updatePassword(lobbyId, password || null);
            // Update local lobby state
            setLobby(prev => prev ? { ...prev, hasPassword: !!password, inviteOnly: !!password } : null);
        } catch (err) {
            console.warn('Failed to update password:', err);
        } finally {
            setIsUpdatingPassword(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <section className="rounded-3xl border border-brand-mint/40 bg-gradient-to-br from-brand-ocean to-slate-900 px-8 py-10 shadow-xl">
                <p className="text-sm uppercase tracking-[0.4em] text-brand-mint">
                    Lobby
                </p>
                <EditableLobbyName
                    name={lobby?.name || 'Waiting room'}
                    lobbyId={lobbyId}
                    isCreator={lobby?.creatorId === user?.id}
                    onNameChange={(newName) => socketClient.updateLobbyName(lobbyId, newName)}
                />
                <p className="mt-4 text-lg text-slate-200">
                    Share the link below with a friend to start the battle!
                </p>
            </section>

            <div className="grid gap-6 lg:grid-cols-2">
                {/* Players Card */}
                <Card title="Players" description="Get ready to start the battle!">
                    <div className="space-y-6">
                        {/* Player list with ready status */}
                        <div className="space-y-3">
                            {/* Current user */}
                            <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-4 py-3">
                                <div className="flex items-center gap-3">
                                    <span className="text-2xl">👤</span>
                                    <div>
                                        <p className="font-semibold text-white">You</p>
                                        <p className="text-xs text-slate-400">
                                            {lobby?.creatorId === user?.id ? 'Host' : 'Guest'}
                                        </p>
                                    </div>
                                </div>
                                <span className={`rounded-full px-3 py-1 text-sm font-semibold ${lobby?.readyPlayers?.includes(user?.id || '')
                                    ? 'bg-green-500/20 text-green-400'
                                    : 'bg-yellow-500/20 text-yellow-400'
                                    }`}>
                                    {lobby?.readyPlayers?.includes(user?.id || '') ? '✓ Ready' : '⏳ Not Ready'}
                                </span>
                            </div>

                            {/* Opponent */}
                            {lobby && lobby.players.length > 1 ? (
                                <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-4 py-3">
                                    <div className="flex items-center gap-3">
                                        <span className="text-2xl">👤</span>
                                        <div>
                                            <p className="font-semibold text-white">Opponent</p>
                                            <p className="text-xs text-slate-400">
                                                {lobby.players.find(p => p !== user?.id) === lobby.creatorId ? 'Host' : 'Guest'}
                                            </p>
                                        </div>
                                    </div>
                                    <span className={`rounded-full px-3 py-1 text-sm font-semibold ${lobby?.readyPlayers?.some(id => id !== user?.id)
                                        ? 'bg-green-500/20 text-green-400'
                                        : 'bg-yellow-500/20 text-yellow-400'
                                        }`}>
                                        {lobby?.readyPlayers?.some(id => id !== user?.id) ? '✓ Ready' : '⏳ Not Ready'}
                                    </span>
                                </div>
                            ) : (
                                <div className="flex items-center justify-between rounded-lg border border-dashed border-white/20 bg-white/5 px-4 py-3">
                                    <div className="flex items-center gap-3">
                                        <span className="text-2xl opacity-50">👤</span>
                                        <div>
                                            <p className="font-semibold text-slate-400">Waiting for opponent...</p>
                                            <p className="text-xs text-slate-500">{formatTime(waitingSeconds)}</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Share link */}
                        <div className="space-y-3">
                            <label className="text-sm font-medium text-slate-300">
                                Share this link:
                            </label>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    readOnly
                                    value={`${window.location.origin}/game/${lobbyId}`}
                                    className="flex-1 rounded-lg border-2 border-white/20 bg-slate-900/80 px-4 py-2 text-sm text-white"
                                />
                                <Button onClick={handleCopyLink}>
                                    {copied ? '✓ Copied!' : '📋 Copy'}
                                </Button>
                            </div>
                        </div>

                        {/* Ready and Leave buttons */}
                        <div className="flex gap-3">
                            <Button
                                onClick={handleToggleReady}
                                variant={lobby?.readyPlayers?.includes(user?.id || '') ? 'secondary' : 'primary'}
                                className="flex-1"
                            >
                                {lobby?.readyPlayers?.includes(user?.id || '') ? '⏸️ Cancel Ready' : '✓ Ready'}
                            </Button>
                            <Button variant="ghost" onClick={handleLeaveLobby}>
                                ← Leave
                            </Button>
                        </div>

                        {/* Game start info */}
                        {lobby && lobby.players.length === 2 && (
                            <p className={`text-center text-sm ${lobby.readyPlayers?.length === 2
                                ? 'text-green-400'
                                : 'text-slate-400'
                                }`}>
                                {lobby.readyPlayers?.length === 2
                                    ? '🚀 Both players ready! Starting game...'
                                    : `Waiting for ${2 - (lobby.readyPlayers?.length || 0)} player(s) to be ready`
                                }
                            </p>
                        )}
                    </div>
                </Card>

                {/* Game Settings Card */}
                <Card title="Game settings" description="Your battle configuration">
                    <div className="space-y-4">
                        <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-4 py-3">
                            <span className="text-slate-400">Board size</span>
                            <span className="font-semibold text-white">
                                {lobby?.boardSize || 10}×{lobby?.boardSize || 10}
                            </span>
                        </div>
                        <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-4 py-3">
                            <span className="text-slate-400">Time per turn</span>
                            <span className="font-semibold text-white">
                                {lobby?.timePerTurnSeconds || 30}s
                            </span>
                        </div>
                        <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-4 py-3">
                            <span className="text-slate-400">Players</span>
                            <span className="font-semibold text-white">
                                {lobby?.players.length || 1} / 2
                            </span>
                        </div>
                        <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-4 py-3">
                            <span className="text-slate-400">Status</span>
                            <span className={`font-semibold ${lobby?.status === 'waiting' ? 'text-yellow-400' : 'text-brand-mint'}`}>
                                {lobby?.status === 'waiting' ? '⏳ Waiting' : lobby?.status === 'full' ? '✅ Ready' : '🎮 Started'}
                            </span>
                        </div>
                        {lobby?.inviteOnly && (
                            <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-4 py-3">
                                <span className="text-slate-400">Privacy</span>
                                <span className="font-semibold text-orange-400">
                                    🔒 Password Protected
                                </span>
                            </div>
                        )}
                        {/* Password Edit */}
                        <div className="rounded-lg border border-white/10 bg-white/5 px-4 py-3">
                            <div className="flex items-center justify-between">
                                <span className="text-slate-400">Password</span>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="text"
                                        placeholder={lobby?.hasPassword ? '••••••' : 'No password'}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-32 rounded-md border border-white/20 bg-slate-900/80 px-2 py-1 text-sm text-white placeholder-slate-500 focus:border-brand-mint focus:outline-none"
                                    />
                                    <button
                                        onClick={handlePasswordUpdate}
                                        disabled={isUpdatingPassword}
                                        className="rounded-md bg-brand-mint/20 px-2 py-1 text-xs font-semibold text-brand-mint hover:bg-brand-mint/30 disabled:opacity-50"
                                    >
                                        {isUpdatingPassword ? '...' : password ? 'Set' : 'Clear'}
                                    </button>
                                </div>
                            </div>
                            <p className="mt-1 text-xs text-slate-500">
                                {lobby?.hasPassword ? 'Change or clear password' : 'Add password to make lobby private'}
                            </p>
                        </div>
                    </div>
                </Card>
            </div>

            {/* Tips Section */}
            <Card title="💡 Tips while you wait" description="Get ready for battle">
                <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                        <p className="text-3xl">🎯</p>
                        <p className="mt-2 font-semibold text-white">Target strategically</p>
                        <p className="text-sm text-slate-400">Try to hit ships in a pattern to find them faster</p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                        <p className="text-3xl">🛳️</p>
                        <p className="mt-2 font-semibold text-white">Spread your fleet</p>
                        <p className="text-sm text-slate-400">Don't cluster ships together, make them harder to find</p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                        <p className="text-3xl">⏱️</p>
                        <p className="mt-2 font-semibold text-white">Watch the timer</p>
                        <p className="text-sm text-slate-400">You have {lobby?.timePerTurnSeconds || 30} seconds per turn</p>
                    </div>
                </div>
            </Card>
        </div>
    );
}
