import { useEffect, useCallback, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

import { GameBoard } from '@/features/gameplay/components/GameBoard';
import { FleetPanel, createDefaultFleet, generateRandomFleet, fillFleetPlacement } from '@/features/gameplay/components/FleetPanel';
import { ShipDock } from '@/features/gameplay/components/ShipDock';
import { ChatPanel } from '@/features/gameplay/components/ChatPanel';
import { MatchStatsPanel } from '@/features/gameplay/components/MatchStatsPanel';
import { GameOverModal } from '@/features/gameplay/components/GameOverModal';
import { LobbyWaitingRoom } from '@/features/lobby/components/LobbyWaitingRoom';
import { useGame } from '@/providers/GameProvider';
import { EmptyState } from '@/components/feedback/EmptyState';
import { socketClient } from '@/lib/api';
import type { FleetPlacement, BoardCell } from '@/types/match';

import { ShipSprite } from '@/features/gameplay/components/ShipSprite';

// Empty transparent image to hide default ghost
const EMPTY_IMG = new Image();
EMPTY_IMG.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

function DragPreview({ ship, position }: { ship: FleetPlacement, position: { x: number, y: number } }) {
  // We want the preview to be larger (1.5x) to match the deployment board scale
  const scale = 1.5;
  
  return (
    <div 
      className="fixed pointer-events-none z-[100]"
      style={{
        left: position.x,
        top: position.y,
        // Center the ship on cursor
        transform: `translate(-50%, -50%)`,
      }}
    >
        <div style={{ transform: `scale(${scale})` }}>
            <ShipSprite
                size={ship.size}
                orientation={ship.orientation}
                isPlaced={false} // Always show "floating" style
                isSelected={true} // Add highlight ring? Maybe.
                fillContainer={false}
                scale={1} // Base scale is 1, wrapper scales it to 1.5
            />
        </div>
    </div>
  );
}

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
  const [hasAutoConfirmed, setHasAutoConfirmed] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [hoveredShipId, setHoveredShipId] = useState<string | null>(null);
  const [flaggedCells, setFlaggedCells] = useState<Set<string>>(new Set());
  const [dragCursorPos, setDragCursorPos] = useState<{ x: number, y: number } | null>(null);

  // Track global mouse position for custom drag cursor
  const handleGlobalDragOver = useCallback((e: React.DragEvent) => {
    // We must preventDefault to allow dropping anywhere (and getting dragover events)
    e.preventDefault();
    setDragCursorPos({ x: e.clientX, y: e.clientY });
  }, []);

  // Handle right click to toggle flag on opponent board
  const handleRightClick = useCallback((cell: BoardCell) => {
    // Only allow flagging on unknown cells
    if (cell.state !== 'unknown') return;

    setFlaggedCells(prev => {
      const newSet = new Set(prev);
      const key = `${cell.x},${cell.y}`;
      if (newSet.has(key)) {
        newSet.delete(key);
      } else {
        newSet.add(key);
      }
      return newSet;
    });
  }, []);

  // Initialize fleet based on match template or default
  useEffect(() => {
    // Only initialize if fleet is empty
    if (localFleet.length > 0) return;

    if (match?.templateId) {
      console.log(`🚢 Initializing fleet for template: ${match.templateId}`);
      try {
        const fleet = createDefaultFleet(match.templateId);
        if (fleet && fleet.length > 0) {
          setLocalFleet(fleet);
        } else {
          console.error("❌ createDefaultFleet returned empty!");
          setLocalFleet(createDefaultFleet('standard')); // Fallback
        }
      } catch (e) {
        console.error("❌ Error creating fleet:", e);
        setLocalFleet(createDefaultFleet('standard'));
      }
    } else if (isDeploymentPhase) {
        // Fallback if match info is missing but we're in deployment
        console.log("🚢 Match template missing, initializing standard fleet");
        setLocalFleet(createDefaultFleet('standard'));
    }
  }, [match?.templateId, localFleet.length, isDeploymentPhase]);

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

  // Helper to safely check if ship can be placed
  const canPlaceShip = useCallback((ship: FleetPlacement, cell: BoardCell, boardSize: number, fleet: FleetPlacement[]) => {
    for (let i = 0; i < ship.size; i++) {
        const x = ship.orientation === 'horizontal' ? cell.x + i : cell.x;
        const y = ship.orientation === 'vertical' ? cell.y + i : cell.y;
  
        if (x >= boardSize || y >= boardSize) return false;
  
        const occupied = fleet.some(s =>
          s.id !== ship.id &&
          s.coordinates.some(c => c.x === x && c.y === y)
        );
        if (occupied) return false;
      }
      return true;
  }, []);

  // Handle ship placement on board click
  const handleBoardClick = useCallback((cell: BoardCell) => {
    if (!selectedShipId || !isDeploymentPhase) return;

    const ship = localFleet.find(s => s.id === selectedShipId);
    if (!ship || ship.coordinates.length > 0) return;

    const boardSize = match?.boardSize ?? 10;
    
    // Check validity using current fleet state
    if (!canPlaceShip(ship, cell, boardSize, localFleet)) {
        console.warn('Invalid placement');
        return;
    }

    // Calculate valid coordinates
    const coordinates: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < ship.size; i++) {
      const x = ship.orientation === 'horizontal' ? cell.x + i : cell.x;
      const y = ship.orientation === 'vertical' ? cell.y + i : cell.y;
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
  }, [selectedShipId, localFleet, isDeploymentPhase, match?.boardSize, canPlaceShip]);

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

  // Handle ship placement via drop
  const handleShipDrop = useCallback((cell: BoardCell, shipId: string) => {
    if (!isDeploymentPhase) return;

    const ship = localFleet.find(s => s.id === shipId);
    if (!ship) return;

    const boardSize = match?.boardSize ?? 10;
    
    if (!canPlaceShip(ship, cell, boardSize, localFleet)) {
        console.warn('Invalid placement');
        return;
    }

    const coordinates: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < ship.size; i++) {
        const x = ship.orientation === 'horizontal' ? cell.x + i : cell.x;
        const y = ship.orientation === 'vertical' ? cell.y + i : cell.y;
        coordinates.push({ x, y });
    }

    setLocalFleet(prev => prev.map(s =>
      s.id === ship.id
        ? { ...s, coordinates }
        : s
    ));

    if (selectedShipId === shipId) {
      setSelectedShipId(null);
    }
    setDragCursorPos(null); // Clear preview
  }, [localFleet, isDeploymentPhase, match?.boardSize, selectedShipId, canPlaceShip]);



  // Handle ship rotation
  const handleRotateShip = useCallback((shipId: string) => {
    setLocalFleet(prev => prev.map(ship => {
      if (ship.id !== shipId) return ship;
      return {
        ...ship,
        orientation: ship.orientation === 'horizontal' ? 'vertical' : 'horizontal',
        coordinates: [], // Reset coordinates when rotating
      };
    }));
  }, []);

    // Handle complete randomization
    const handleRandomizeFleet = useCallback(() => {
        const boardSize = match?.boardSize ?? 10;
        const randomFleet = generateRandomFleet(boardSize, match?.templateId);
        setLocalFleet(randomFleet);
        setSelectedShipId(null);
    }, [match?.boardSize, match?.templateId]);

    // Handle auto-fill and confirm for timeout
    const handleAutoFillAndConfirm = useCallback(() => {
        console.log('⏰ Timeout! Auto-filling and confirming fleet...');
        const boardSize = match?.boardSize ?? 10;
        const filledFleet = fillFleetPlacement(localFleet, boardSize);
        console.log('🤖 Auto-filled fleet:', filledFleet);
        setLocalFleet(filledFleet);
        handleConfirmDeployment(filledFleet);
    }, [localFleet, match?.boardSize, handleConfirmDeployment]);


  // Check if all ships are placed
  const allShipsPlaced = localFleet.every(s => s.coordinates.length > 0);

  // Show deployment board during deployment phase, otherwise show match board
  const ownBoardToShow = isDeploymentPhase ? deploymentBoard : match?.ownBoard;

  // Sync local timer with server state
  useEffect(() => {
    if (match?.timerSeconds !== undefined) {
      console.log('Syncing timer:', match.timerSeconds);
      setTimeRemaining(match.timerSeconds);
    }
  }, [match?.timerSeconds, match?.currentTurn]);

  // Countdown interval & Check for Timeout Auto-Confirm
  useEffect(() => {
    const isTimerRunning = match?.status === 'in-progress' || (isDeploymentPhase && match?.status === 'deploying');
    
    if (!match || !isTimerRunning) return;

    if (timeRemaining > 0) {
        const timer = setInterval(() => {
            setTimeRemaining((prev) => Math.max(0, prev - 1));
        }, 1000);
        return () => clearInterval(timer);
    } else if (isDeploymentPhase && timeRemaining === 0 && !hasAutoConfirmed && localFleet.length > 0) {
        console.log('⚡ Triggering auto-confirm!');
        // Time is up during deployment!
        setHasAutoConfirmed(true);
        handleAutoFillAndConfirm();
    }
  }, [match?.status, timeRemaining, isDeploymentPhase, hasAutoConfirmed, handleAutoFillAndConfirm, match, localFleet.length]);


  // Handle ship drag start (generic for dock or board)
  const handleShipDragStart = useCallback((shipId: string, e: React.DragEvent) => {
    // Hide default drag image
    e.dataTransfer.setDragImage(EMPTY_IMG, 0, 0);
    e.dataTransfer.setData('text/plain', shipId);
    
    if (isDeploymentPhase) {
      setSelectedShipId(shipId);
    }
  }, [isDeploymentPhase]);

  // Handle return to dock (clear coordinates)
  const handleReturnToDock = useCallback((shipId: string) => {
    if (!isDeploymentPhase) return;
    setLocalFleet(prev => prev.map(ship => 
      ship.id === shipId ? { ...ship, coordinates: [] } : ship
    ));
    setSelectedShipId(shipId); 
    setDragCursorPos(null); // Clear preview when dropped
  }, [isDeploymentPhase]);

  const handleShipClickOnBoard = useCallback((shipId: string, _e: React.MouseEvent) => {
    if (!isDeploymentPhase) return;
    
    if (selectedShipId === shipId) {
      // Attempt in-place rotation
      const ship = localFleet.find(s => s.id === shipId);
      if (!ship || ship.coordinates.length === 0) return;

      const newOrientation: 'horizontal' | 'vertical' = ship.orientation === 'horizontal' ? 'vertical' : 'horizontal';
      const pivot = ship.coordinates[0];
      const boardSize = match?.boardSize ?? 10;
      
      const tempShip = { ...ship, orientation: newOrientation };
      const cell = { ...pivot, state: 'unknown' as const };
      
      if (canPlaceShip(tempShip, cell, boardSize, localFleet)) {
         const newCoords: { x: number; y: number }[] = [];
         for(let i=0; i<ship.size; i++) {
            const x = newOrientation === 'horizontal' ? pivot.x + i : pivot.x;
            const y = newOrientation === 'vertical' ? pivot.y + i : pivot.y;
            newCoords.push({ x, y });
         }
         
         setLocalFleet(prev => prev.map(s => 
            s.id === shipId ? { ...s, orientation: newOrientation, coordinates: newCoords } : s
         ));
      } else {
        console.warn('Cannot rotate ship here');
      }

    } else {
      setSelectedShipId(shipId);
    }
  }, [isDeploymentPhase, selectedShipId, localFleet, match?.boardSize, canPlaceShip]);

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
  if (!match && matchId && (status === 'error' || status === 'idle')) {
    return (
        <div className="container max-w-5xl mx-auto py-8 px-4 min-h-screen flex flex-col">
            <LobbyWaitingRoom lobbyId={matchId} />
        </div>
    );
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

  const draggedShip = selectedShipId ? localFleet.find(s => s.id === selectedShipId) : null;

  return (
    <div 
        className="h-full w-full flex flex-col p-4 bg-slate-950 overflow-hidden"
        onDragOver={handleGlobalDragOver}
        onDrop={() => setDragCursorPos(null)} // Catch-all for cancelling drag
        onDragEnd={() => setDragCursorPos(null)} // Also catch drag end
    >
      {/* Custom Drag Preview */}
      {isDeploymentPhase && dragCursorPos && draggedShip && (
        <DragPreview ship={draggedShip} position={dragCursorPos} />
      )}

      {/* Game Over Modal */}
      {gameOverData && <GameOverModal />}

      {/* Header with timer - compact */}
      <header className="flex-none flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-6 py-3 mb-4">
        <button 
          onClick={() => navigate('/')}
          className="text-slate-400 hover:text-white flex items-center gap-2 text-base transition-colors"
        >
          ← Back
        </button>
        
        {/* Center: Timer & Status */}
        <div className="flex flex-col items-center">
          <p className={`text-2xl font-bold tracking-widest tabular-nums leading-none ${timeRemaining < 10 && isDeploymentPhase ? 'text-red-500 animate-pulse' : 'text-white'}`}>
            {timeRemaining}
            <span className="text-sm font-normal text-slate-400 ml-1">s</span>
          </p>
          <p className={`text-sm font-medium tracking-wider uppercase ${isMyTurn ? 'text-brand-mint' : 'text-slate-400'}`}>
            {isDeploymentPhase 
              ? 'Place Your Ships' 
              : isMyTurn 
                ? '🎯 Your Turn' 
                : 'Waiting for Opponent...'}
          </p>
        </div>

        {/* Right side: Enemy Status */}
        <div className="flex items-center gap-3 bg-slate-900/50 px-3 py-1.5 rounded-lg border border-white/5">
          <span className="text-xl">👾</span>
          <div className="flex flex-col items-end">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Enemy Status</span>
            <span className={`text-xs font-medium ${
              isDeploymentPhase 
                ? (match?.opponentReady ? 'text-green-400' : 'text-yellow-400')
                : 'text-rose-400'
            }`}>
              {isDeploymentPhase 
                ? (match?.opponentReady ? 'Ready' : 'Deploying...') 
                : 'Active'}
            </span>
          </div>
        </div>
      </header>


      {/* Main game layout: Ships | Grid | Score */}
      {/* Main game layout: Ships | Grid | Score */}
      <div className="flex-1 flex gap-6 min-h-0">
        {/* LEFT: Ship Dock - fixed width */}
        <div className="w-[300px] flex-none h-full">
          {isDeploymentPhase ? (
            <ShipDock
              fleet={localFleet}
              onDragStart={handleShipDragStart}
              onRotate={handleRotateShip}
              selectedShipId={selectedShipId}
              onConfirm={allShipsPlaced ? () => handleConfirmDeployment(localFleet) : undefined}
              onRandomize={handleRandomizeFleet}
              onShipHover={setHoveredShipId}
              onReturnToDock={handleReturnToDock}
            />
          ) : (
            <FleetPanel
              fleet={match?.fleet}
              isDeploymentPhase={false}
              onShipHover={setHoveredShipId}
            />
          )}
        </div>

        {/* CENTER: Game Board */}
        <div className="flex-1 flex flex-col items-center justify-center p-4 rounded-3xl bg-slate-900/50 border border-white/5 h-full relative min-w-0 overflow-hidden">
          <div className={`flex items-center justify-center transition-all duration-500 ${
            isDeploymentPhase 
              ? 'flex-col transform scale-150 origin-center' 
              : 'flex-row gap-8 transform scale-110' 
          }`}>
            <GameBoard
              label={isDeploymentPhase ? '' : 'Your fleet'}
              board={ownBoardToShow}
              disabled={!isDeploymentPhase}
              isMyTurn={isDeploymentPhase}
              placedShips={isDeploymentPhase ? localFleet : match?.fleet}
              onSelect={isDeploymentPhase ? handleBoardClick : undefined}
              onDropCell={isDeploymentPhase ? handleShipDrop : undefined}
              highlightedShipId={hoveredShipId}
              onShipDragStart={isDeploymentPhase ? handleShipDragStart : undefined}
              onShipClick={isDeploymentPhase ? handleShipClickOnBoard : undefined}
            />
            
            {/* Opponent board during battle */}
            {!isDeploymentPhase && (
              <div className="animate-in fade-in slide-in-from-right-8 duration-700">
                <GameBoard
                  label="Target grid"
                  board={match?.opponentBoard}
                  disabled={isDeploymentPhase}
                  isMyTurn={isMyTurn && !isDeploymentPhase}
                  onSelect={(cell) => {
                    // Clear flag if present when firing
                    if (flaggedCells.has(`${cell.x},${cell.y}`)) {
                      handleRightClick(cell);
                    }
                    fireAt({ x: cell.x, y: cell.y });
                  }}
                  onRightClick={handleRightClick}
                  flaggedCells={flaggedCells}
                />
              </div>
            )}
          </div>
        </div>
        {/* RIGHT: Stats & Chat - fixed width */}
        <div className="w-[350px] flex-none h-full flex flex-col gap-4">
          <MatchStatsPanel match={match ?? undefined} />
          {/* Chat - fill remaining space */}
          <div className="flex-1 min-h-0">
            <ChatPanel messages={chatMessages} onSend={sendChat} className="bg-slate-900/40 border-white/10" />
          </div>
        </div>
      </div>
    </div>
  );
}
