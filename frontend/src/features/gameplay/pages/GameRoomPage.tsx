import { useEffect } from 'react';
import { useParams } from 'react-router-dom';

import { GameBoard } from '@/features/gameplay/components/GameBoard';
import { FleetPanel } from '@/features/gameplay/components/FleetPanel';
import { TurnInfoPanel } from '@/features/gameplay/components/TurnInfoPanel';
import { ChatPanel } from '@/features/gameplay/components/ChatPanel';
import { useGame } from '@/providers/GameProvider';
import { EmptyState } from '@/components/feedback/EmptyState';

export function GameRoomPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const { match, connectToMatch, fireAt, sendChat, status } = useGame();

  useEffect(() => {
    if (!matchId) return;
    connectToMatch(matchId).catch((error) =>
      console.warn('Pending WebSocket integration', error),
    );
  }, [connectToMatch, matchId]);

  if (!match && status !== 'connecting') {
    return (
      <EmptyState
        title="No match data yet"
        description="Use quick play or create a lobby to generate an ID, then navigate to /game/:id."
      />
    );
  }

  return (
    <div className="space-y-6">
      <header className="rounded-3xl border border-white/10 bg-white/5 px-8 py-6">
        <p className="text-sm uppercase tracking-[0.4em] text-brand-mint">
          Match room
        </p>
        <h2 className="text-3xl font-bold text-white">
          {match ? `Operation ${match.id}` : 'Connecting…'}
        </h2>
        <p className="text-sm text-slate-300">
          Gameplay owner controls everything on this screen: placement, board
          state, timers, and chat integration.
        </p>
      </header>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <GameBoard label="Your fleet" board={match?.ownBoard} disabled />
          <GameBoard
            label="Target grid"
            board={match?.opponentBoard}
            onSelect={(cell) => fireAt({ x: cell.x, y: cell.y })}
          />
        </div>
        <div className="space-y-6">
          <TurnInfoPanel match={match ?? undefined} />
          <FleetPanel fleet={match?.fleet} />
        </div>
      </div>
      <ChatPanel onSend={sendChat} />
    </div>
  );
}
