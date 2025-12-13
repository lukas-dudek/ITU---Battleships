import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { api, socketClient } from '@/lib/api';
import type { Lobby } from '@/types/lobby';

interface LobbyWaitingRoomProps {
    lobbyId: string;
}

export function LobbyWaitingRoom({ lobbyId }: LobbyWaitingRoomProps) {
    const navigate = useNavigate();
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

        socketClient.joinLobby(lobbyId);
        socketClient.onLobbyUpdate(handleLobbyUpdate);
        socketClient.onGameStarting(handleGameStarting);

        return () => {
            socketClient.leaveLobby(lobbyId);
            socketClient.getSocket()?.off('lobby-update', handleLobbyUpdate);
            socketClient.getSocket()?.off('game-starting', handleGameStarting);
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

    const handleLeaveLobby = async () => {
        try {
            await api.lobby.leaveLobby(lobbyId);
            navigate('/');
        } catch (err) {
            console.warn('Failed to leave lobby:', err);
            navigate('/');
        }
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
                <h2 className="mt-2 text-4xl font-bold">
                    {lobby?.name || 'Waiting room'}
                </h2>
                <p className="mt-4 text-lg text-slate-200">
                    Share the link below with a friend to start the battle!
                </p>
            </section>

            <div className="grid gap-6 lg:grid-cols-2">
                {/* Waiting Card */}
                <Card title="Waiting for opponent" description="Invite a friend to join your game">
                    <div className="space-y-6">
                        {/* Animated waiting indicator */}
                        <div className="flex flex-col items-center py-8">
                            <div className="relative mb-6">
                                <div className="h-24 w-24 animate-pulse rounded-full border-4 border-brand-mint/30 bg-brand-mint/10" />
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <span className="text-4xl">⏳</span>
                                </div>
                                <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-brand-mint" style={{ animationDuration: '2s' }} />
                            </div>
                            <p className="text-xl font-semibold text-white">
                                Waiting for opponent...
                            </p>
                            <p className="text-lg text-brand-mint">
                                {formatTime(waitingSeconds)}
                            </p>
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

                        {/* Leave button */}
                        <Button variant="ghost" onClick={handleLeaveLobby} className="w-full">
                            ← Leave Lobby
                        </Button>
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
