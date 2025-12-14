/**
 * @file TurnInfoPanel.tsx
 * @author Robin Jarůšek (xjarusr00)
 * 
 * Indicator for current turn and timer.
 */
import { useEffect, useState, useRef } from 'react';

import { Card } from '@/components/ui/Card';
import type { MatchState } from '@/types/match';

interface TurnInfoPanelProps {
  match?: MatchState | null;
  isMyTurn?: boolean;
}

export function TurnInfoPanel({ match, isMyTurn = false }: TurnInfoPanelProps) {
  const [timeLeft, setTimeLeft] = useState(30);
  const prevTurnRef = useRef(match?.currentTurn);

  // Reset timer when turn changes or when match timerSeconds updates
  useEffect(() => {
    const turnChanged = prevTurnRef.current !== match?.currentTurn;
    prevTurnRef.current = match?.currentTurn;

    if (turnChanged || match?.timerSeconds !== undefined) {
      setTimeLeft(match?.timerSeconds ?? 30);
    }
  }, [match?.timerSeconds, match?.currentTurn]);

  // Countdown timer - runs every second when game is in-progress
  useEffect(() => {
    if (match?.status !== 'in-progress') return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [match?.status, match?.currentTurn]);

  const getStatusText = () => {
    switch (match?.status) {
      case 'deploying':
        return 'Fleet Deployment';
      case 'in-progress':
        return isMyTurn ? 'Your Turn!' : "Opponent's Turn";
      case 'finished':
        return 'Game Over';
      default:
        return 'Connecting...';
    }
  };

  const getStatusColor = () => {
    if (match?.status === 'finished') return 'text-yellow-400';
    if (isMyTurn) return 'text-brand-mint';
    return 'text-slate-300';
  };

  return (
    <Card title="Mission status" description="Real-time game state">
      <dl className="grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs uppercase tracking-wide text-slate-500">
            Phase
          </dt>
          <dd className={`text-xl font-semibold ${getStatusColor()}`}>
            {getStatusText()}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-slate-500">
            Current turn
          </dt>
          <dd className={`text-xl font-semibold ${isMyTurn ? 'text-brand-mint' : 'text-slate-300'}`}>
            {match?.currentTurn === 'self' ? '🎯 You' : '⏳ Opponent'}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-slate-500">
            Timer
          </dt>
          <dd className={`text-xl font-semibold ${timeLeft <= 10 ? 'text-red-400 animate-pulse' : 'text-brand-mint'
            }`}>
            {timeLeft}s
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-slate-500">
            Board size
          </dt>
          <dd className="text-xl font-semibold text-white">
            {match?.boardSize ?? 10}×{match?.boardSize ?? 10}
          </dd>
        </div>
      </dl>
    </Card>
  );
}
