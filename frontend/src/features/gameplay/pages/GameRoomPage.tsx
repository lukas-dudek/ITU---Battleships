import { useEffect, useCallback, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

import { GameBoard } from '@/features/gameplay/components/GameBoard';
import { FleetPanel } from '@/features/gameplay/components/FleetPanel';
import { createDefaultFleet } from '@/features/gameplay/fleetUtils';
import { TurnInfoPanel } from '@/features/gameplay/components/TurnInfoPanel';
import { ChatPanel } from '@/features/gameplay/components/ChatPanel';
import { GameOverModal } from '@/features/gameplay/components/GameOverModal';
import { LobbyWaitingRoom } from '@/features/lobby/components/LobbyWaitingRoom';
import { useGame } from '@/providers/GameProvider';
import { EmptyState } from '@/components/feedback/EmptyState';
import { socketClient } from '@/lib/api';
import type { FleetPlacement, BoardCell } from '@/types/match';

export function GameRoomPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const navigate = useNavigate();
  const {
    match,
    connectToMatch,
    disconnect,
    fireAt,
    sendChat,
    placeFleet,
    status,
    chatMessages,
    gameOverData,
    isMyTurn,
    isDeploymentPhase,
  } = useGame();

  // Local state for ship placement during deployment
  const [localFleet, setLocalFleet] = useState<FleetPlacement[]>([]);
  const [selectedShipId, setSelectedShipId] = useState<string | null>(null);
  const [deploymentBoard, setDeploymentBoard] = useState<BoardCell[][]>([]);

  // Initialize fleet based on match template
  useEffect(() => {
    if (match?.templateId) {
      console.log(`🚢 Initializing fleet for template: ${match.templateId}`);
      setLocalFleet(createDefaultFleet(match.templateId));
    }
  }, [match?.templateId]);

  // Initialize deployment board
  useEffect(() => {
    const boardSize = match?.boardSize ?? 10;
    const board: BoardCell[][] = Array.from({ length: boardSize }, (_, y) =>
      Array.from({ length: boardSize }, (__, x) => ({
        x,
        y,
        state: 'unknown' as const,
      }))
    );
    setDeploymentBoard(board);
  }, [match?.boardSize]);

  // Update deployment board when fleet changes
  useEffect(() => {
    if (!isDeploymentPhase) return;

    const boardSize = match?.boardSize ?? 10;
    const newBoard: BoardCell[][] = Array.from({ length: boardSize }, (_, y) =>
      Array.from({ length: boardSize }, (__, x) => ({
        x,
        y,
        state: 'unknown' as const,
      }))
    );

    // Mark ship positions
    for (const ship of localFleet) {
      for (const coord of ship.coordinates) {
        if (coord.y < boardSize && coord.x < boardSize) {
          newBoard[coord.y][coord.x].state = 'ship';
        }
      }
    }

    setDeploymentBoard(newBoard);
  }, [localFleet, isDeploymentPhase, match?.boardSize]);

  // Connect to match and listen for game-starting event
  useEffect(() => {
    if (!matchId) return;

    // Clear any stale match state from previous games
    disconnect();

    // Join the lobby room for real-time updates
    socketClient.joinLobby(matchId);

    // Listen for game-starting event (when both players join lobby)
    const handleGameStarting = (data: { matchId: string; lobbyId: string }) => {
      console.log('🎮 Game starting from lobby:', data);
      if (data.lobbyId === matchId) {
        // Navigate to the actual game
        navigate(`/game/${data.matchId}`, { replace: true });
      }
    };

    socketClient.onGameStarting(handleGameStarting);

    // Try to connect to match
    connectToMatch(matchId).catch((error) => {
      console.warn('Failed to connect to match:', error);
      // LobbyWaitingRoom will be shown if no match data
    });

    return () => {
      socketClient.leaveLobby(matchId);
      socketClient.getSocket()?.off('game-starting', handleGameStarting);
    };
  }, [connectToMatch, disconnect, matchId, navigate]);

  // Handle fleet changes from FleetPanel
  const handleFleetChange = useCallback((fleet: FleetPlacement[]) => {
    setLocalFleet(fleet);
    // Find selected ship
    const selected = fleet.find(s => s.coordinates.length === 0);
    if (selected && !selectedShipId) {
      setSelectedShipId(selected.id);
    }
  }, [selectedShipId]);

  // Handle ship placement on board click
  const handleBoardClick = useCallback((cell: BoardCell) => {
    if (!selectedShipId || !isDeploymentPhase) return;

    const ship = localFleet.find(s => s.id === selectedShipId);
    if (!ship || ship.coordinates.length > 0) return;

    const boardSize = match?.boardSize ?? 10;
    const coordinates: Array<{ x: number; y: number }> = [];

    // Calculate ship coordinates based on orientation
    for (let i = 0; i < ship.size; i++) {
      const x = ship.orientation === 'horizontal' ? cell.x + i : cell.x;
      const y = ship.orientation === 'vertical' ? cell.y + i : cell.y;

      // Check bounds
      if (x >= boardSize || y >= boardSize) {
        console.warn('Ship would go out of bounds');
        return;
      }

      // Check collision with other ships
      const occupied = localFleet.some(s =>
        s.id !== ship.id &&
        s.coordinates.some(c => c.x === x && c.y === y)
      );
      if (occupied) {
        console.warn('Ship would collide with another ship');
        return;
      }

      coordinates.push({ x, y });
    }

    // Update ship with new coordinates
    setLocalFleet(prev => prev.map(s =>
      s.id === ship.id
        ? { ...s, coordinates }
        : s
    ));

    // Select next unplaced ship
    const nextShip = localFleet.find(s => s.id !== ship.id && s.coordinates.length === 0);
    setSelectedShipId(nextShip?.id ?? null);
  }, [selectedShipId, localFleet, isDeploymentPhase, match?.boardSize]);

  // Handle ship placement via drop
  const handleShipDrop = useCallback((cell: BoardCell, shipId: string) => {
    if (!isDeploymentPhase) return;

    const ship = localFleet.find(s => s.id === shipId);
    if (!ship) return;

    // Allow moving already placed ships? The user asked for "manual placing", usually DnD implies you can move things around.
    // The current click logic: "if (!ship || ship.coordinates.length > 0) return;" prevents moving.
    // Let's allow moving for DnD as it's more intuitive.
    // If ship is already placed, we just enable moving it to new location.

    const boardSize = match?.boardSize ?? 10;
    const coordinates: Array<{ x: number; y: number }> = [];

    // Calculate ship coordinates based on orientation
    for (let i = 0; i < ship.size; i++) {
      const x = ship.orientation === 'horizontal' ? cell.x + i : cell.x;
      const y = ship.orientation === 'vertical' ? cell.y + i : cell.y;

      // Check bounds
      if (x >= boardSize || y >= boardSize) {
        console.warn('Ship would go out of bounds');
        return;
      }

      // Check collision with other ships (excluding itself)
      const occupied = localFleet.some(s =>
        s.id !== ship.id &&
        s.coordinates.some(c => c.x === x && c.y === y)
      );
      if (occupied) {
        console.warn('Ship would collide with another ship');
        return;
      }

      coordinates.push({ x, y });
    }

    setLocalFleet(prev => prev.map(s =>
      s.id === ship.id
        ? { ...s, coordinates }
        : s
    ));

    if (selectedShipId === shipId) {
      setSelectedShipId(null); // Deselect if we just placed the selected one
    }

  }, [localFleet, isDeploymentPhase, match?.boardSize, selectedShipId]);

  // Handle confirm deployment
  const handleConfirmDeployment = useCallback((fleet: FleetPlacement[]) => {
    if (!match) return;

    const layout = fleet.map(ship => ({
      id: ship.id,
      start: ship.coordinates[0] || { x: 0, y: 0 },
      orientation: ship.orientation,
      size: ship.size,
    }));

    placeFleet({ layout });
  }, [match, placeFleet]);

  // Debug logging
  console.log('🔍 GameRoomPage render:', { matchId, status, hasMatch: !!match });

  // Show loading while connecting
  if (status === 'connecting') {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mb-4 text-4xl">⏳</div>
          <p className="text-xl text-slate-300">Connecting to match...</p>
        </div>
      </div>
    );
  }

  // Show lobby waiting room when we have a matchId but no match data
  // This happens when the "match" is actually a lobby waiting for opponent
  if (!match && matchId && (status === 'error' || status === 'idle')) {
    console.log('📋 Showing LobbyWaitingRoom for:', matchId, 'status:', status);
    return <LobbyWaitingRoom lobbyId={matchId} />;
  }

  // No matchId at all
  if (!match && !matchId) {
    return (
      <EmptyState
        title="No match data yet"
        description="Use quick play or create a lobby to generate an ID, then navigate to /game/:id."
      />
    );
  }

  // Show deployment board during deployment phase, otherwise show match board
  const ownBoardToShow = isDeploymentPhase ? deploymentBoard : match?.ownBoard;

  return (
    <div className="space-y-6">
      {/* Game Over Modal */}
      {gameOverData && <GameOverModal />}

      <header className="rounded-3xl border border-white/10 bg-white/5 px-8 py-6">
        <p className="text-sm uppercase tracking-[0.4em] text-brand-mint">
          {isDeploymentPhase ? 'Deployment Phase' : 'Battle Phase'}
        </p>
        <h2 className="text-3xl font-bold text-white">
          {match ? `Operation ${match.id.slice(0, 8)}...` : 'Connecting…'}
        </h2>
        <p className="text-sm text-slate-300">
          {isDeploymentPhase
            ? 'Drag and drop ships onto the grid, or select a ship and click to place.'
            : isMyTurn
              ? 'Target enemy ships and fire!'
              : 'Waiting for opponent to make their move...'}
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <GameBoard
            label={isDeploymentPhase ? "Place your ships" : "Your fleet"}
            board={ownBoardToShow}
            disabled={!isDeploymentPhase}
            isMyTurn={isDeploymentPhase}
            onSelect={isDeploymentPhase ? handleBoardClick : undefined}
            onDropCell={isDeploymentPhase ? handleShipDrop : undefined}
          />
          {!isDeploymentPhase && (
            <GameBoard
              label="Target grid"
              board={match?.opponentBoard}
              disabled={isDeploymentPhase}
              isMyTurn={isMyTurn && !isDeploymentPhase}
              onSelect={(cell) => fireAt({ x: cell.x, y: cell.y })}
            />
          )}
        </div>
        <div className="space-y-6">
          <TurnInfoPanel match={match ?? undefined} isMyTurn={isMyTurn} />
          <FleetPanel
            fleet={isDeploymentPhase ? localFleet : match?.fleet}
            isDeploymentPhase={isDeploymentPhase}
            boardSize={match?.boardSize}
            templateId={match?.templateId}
            onFleetChange={handleFleetChange}
            onConfirmDeployment={handleConfirmDeployment}
          />
        </div>
      </div>

      {/* Chat is always shown during game */}
      <ChatPanel messages={chatMessages} onSend={sendChat} />
    </div>
  );
}
