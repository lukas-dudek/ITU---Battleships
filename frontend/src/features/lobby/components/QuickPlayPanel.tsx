import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { api, socketClient } from '@/lib/api';
import type { QuickPlayRequest } from '@/types/lobby';

const variants: QuickPlayRequest['variant'][] = ['standard', 'short', 'supershort'];

export function QuickPlayPanel() {
  const navigate = useNavigate();
  const [request, setRequest] = useState<QuickPlayRequest>({
    variant: 'standard',
    ranked: true,
    allowGuests: true,
  });
  const [status, setStatus] = useState<'idle' | 'pending' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [waitTime, setWaitTime] = useState<number>(0);
  const [searchingSeconds, setSearchingSeconds] = useState(0);

  // Listen for match-found event from matchmaking
  useEffect(() => {
    const handleMatchFound = ({ matchId }: { matchId: string }) => {
      console.log('🎮 Match found! Navigating to game:', matchId);
      setStatus('done');
      navigate(`/game/${matchId}`);
    };

    socketClient.onMatchFound(handleMatchFound);

    return () => {
      socketClient.getSocket()?.off('match-found', handleMatchFound);
    };
  }, [navigate]);

  // Searching timer
  useEffect(() => {
    if (status !== 'pending') {
      setSearchingSeconds(0);
      return;
    }

    const interval = setInterval(() => {
      setSearchingSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [status]);

  const handleQuickPlay = async () => {
    setStatus('pending');
    setError(null);
    setSearchingSeconds(0);
    try {
      const ticket = await api.lobby.quickPlay(request);
      console.log('🎟️ Matchmaking ticket:', ticket);
      setWaitTime(ticket.estimatedWaitSeconds);
    } catch (err) {
      setStatus('idle');
      setError(
        err instanceof Error
          ? err.message
          : 'Quick play is waiting for backend integration.',
      );
    }
  };

  const handleCancel = () => {
    setStatus('idle');
    setSearchingSeconds(0);
    // TODO: Call api.lobby.cancelQuickPlay if implemented
  };

  return (
    <Card
      title="Quick play"
      description="Match with a random opponent within 30 seconds."
      actions={
        status === 'pending' ? (
          <Button variant="secondary" onClick={handleCancel}>
            Cancel
          </Button>
        ) : (
          <Button onClick={handleQuickPlay}>
            Find opponent
          </Button>
        )
      }
    >
      {status === 'pending' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-center gap-3 py-4">
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-3 w-3 animate-bounce rounded-full bg-brand-mint"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
            <span className="text-lg text-white">Searching for opponent...</span>
          </div>
          <div className="text-center text-sm text-slate-400">
            <p>Time elapsed: {searchingSeconds}s</p>
            {waitTime > 0 && <p>Estimated wait: ~{waitTime}s</p>}
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-3">
            {variants.map((variant) => (
              <button
                key={variant}
                type="button"
                onClick={() => setRequest((prev) => ({ ...prev, variant }))}
                className={`rounded-lg border-2 px-5 py-2 text-sm font-semibold capitalize transition-all duration-200 ${request.variant === variant
                    ? 'border-brand-mint bg-brand-mint/20 text-brand-mint shadow-[0_0_15px_rgba(110,231,183,0.3)]'
                    : 'border-white/30 bg-white/5 text-white hover:border-white hover:bg-white/10'
                  }`}
              >
                {variant === 'standard' && '⏱️ '}
                {variant === 'short' && '⚡ '}
                {variant === 'supershort' && '🚀 '}
                {variant}
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-300">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={request.ranked}
                onChange={(event) =>
                  setRequest((prev) => ({ ...prev, ranked: event.target.checked }))
                }
              />
              Ranked matchmaking
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={request.allowGuests}
                onChange={(event) =>
                  setRequest((prev) => ({
                    ...prev,
                    allowGuests: event.target.checked,
                  }))
                }
              />
              Allow guest players
            </label>
          </div>
        </>
      )}
      {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
    </Card>
  );
}
