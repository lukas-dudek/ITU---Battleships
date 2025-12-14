import type { BoardCell, FleetPlacement } from '@/types/match';
import { ShipSprite } from './ShipSprite';

interface GameBoardProps {
  label: string;
  board?: BoardCell[][];
  disabled?: boolean;
  isMyTurn?: boolean;
  placedShips?: FleetPlacement[];
  onSelect?: (cell: BoardCell) => void;
  onDropCell?: (cell: BoardCell, shipId: string) => void;
  highlightedShipId?: string | null;
  onRightClick?: (cell: BoardCell) => void;
  flaggedCells?: Set<string>;
  onShipDragStart?: (shipId: string, e: React.DragEvent) => void;
  onShipClick?: (shipId: string, e: React.MouseEvent) => void;
}

const defaultBoard: BoardCell[][] = Array.from({ length: 10 }).map((_, y) =>
  Array.from({ length: 10 }).map((__, x) => ({
    x,
    y,
    state: 'unknown' as const,
  })),
);

function getCellStyle(cell: BoardCell, disabled: boolean, isMyTurn: boolean): string {
  const base = 'h-10 w-10 rounded-lg border text-xs font-semibold transition-all duration-150';

  switch (cell.state) {
    case 'hit':
      return `${base} border-rose-400/50 bg-rose-500/60 text-rose-100`;
    case 'sunk':
      return `${base} border-rose-600 bg-rose-600/80 text-white ring-2 ring-rose-400/50`;
    case 'miss':
      return `${base} border-slate-600/50 bg-slate-700/80 text-slate-400`;
    case 'ship':
      // Make ship cells transparent so the SVG shows through
      return `${base} border-emerald-400/30 bg-transparent`;
    default:
      if (disabled) {
        return `${base} border-white/5 bg-white/5 cursor-not-allowed`;
      }
      return `${base} border-white/5 bg-white/5 ${isMyTurn ? 'hover:bg-brand-mint/20 hover:border-brand-mint/50 cursor-crosshair' : 'cursor-not-allowed opacity-50'}`;
  }
}

// Cell size in pixels (increased for better visibility)
const CELL_SIZE = 40;
// Gap between cells in pixels (matches gap-1)
const CELL_GAP = 4;

export function GameBoard({
  label,
  board = defaultBoard,
  disabled = false,
  isMyTurn = true,
  placedShips = [],
  onSelect,
  onDropCell,
  highlightedShipId,
  onRightClick,
  flaggedCells,
  onShipDragStart,
  onShipClick,
}: GameBoardProps) {
  const handleCellClick = (cell: BoardCell) => {
    if (disabled || !isMyTurn) return;
    // Don't allow clicking on already-shot cells
    if (cell.state !== 'unknown') return;
    onSelect?.(cell);
  };

  const handleContextMenu = (e: React.MouseEvent, cell: BoardCell) => {
    e.preventDefault();
    if (disabled || !isMyTurn || !onRightClick || cell.state !== 'unknown') return;
    onRightClick(cell);
  };

  const handleDragOver = (e: React.DragEvent, _cell: BoardCell) => {
    if (disabled || !isMyTurn || !onDropCell) return;
    e.preventDefault(); // Necessary to allow dropping
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, cell: BoardCell) => {
    if (disabled || !isMyTurn || !onDropCell) return;
    e.preventDefault();
    const shipId = e.dataTransfer.getData('text/plain');
    if (shipId) {
      onDropCell(cell, shipId);
    }
  };

  // Calculate ship position for overlay
  const getShipStyle = (ship: FleetPlacement) => {
    if (ship.coordinates.length === 0) return { display: 'none' };
    
    const startCoord = ship.coordinates[0];
    const left = startCoord.x * (CELL_SIZE + CELL_GAP);
    const top = startCoord.y * (CELL_SIZE + CELL_GAP);
    
    // Calculate dimensions based on orientation
    const length = ship.size * CELL_SIZE + (ship.size - 1) * CELL_GAP;
    const width = CELL_SIZE;
    
    // Should be interactive if not disabled (deployment phase)
    const pointerEvents = disabled ? 'none' : 'auto';
    
    if (ship.orientation === 'horizontal') {
      return {
        position: 'absolute' as const,
        left: `${left}px`,
        top: `${top}px`,
        width: `${length}px`,
        height: `${width}px`,
        zIndex: 20, // Higher than cells
        pointerEvents: pointerEvents as any, 
      };
    } else {
      return {
        position: 'absolute' as const,
        left: `${left}px`,
        top: `${top}px`,
        width: `${width}px`,
        height: `${length}px`,
        zIndex: 20,
        pointerEvents: pointerEvents as any,
      };
    }
  };

  // Create a set of occupied cells for quick lookup
  const occupiedCells = new Set<string>();
  placedShips.forEach(ship => {
    ship.coordinates.forEach(coord => {
      occupiedCells.add(`${coord.x},${coord.y}`);
    });
  });

  // Row labels A-J
  const rowLabels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

  return (
    <div className="space-y-2">
      {/* Board Header / Title - Only show if label is provided */}
      {label && (
        <h3 className="text-center font-bold text-lg tracking-widest text-brand-mint uppercase bg-white/5 rounded-lg py-2 border border-white/5">
          {label}
        </h3>
      )}
      
      <div className="relative rounded-2xl border border-white/10 bg-gradient-to-br from-blue-900/80 to-slate-900/80 p-3">
        {/* Column numbers header */}
        <div className="flex gap-1 mb-1 ml-7">
          {Array.from({ length: board[0]?.length || 10 }, (_, i) => (
            <div key={i} className="h-6 w-10 flex items-center justify-center text-sm font-bold text-white">
              {i + 1}
            </div>
          ))}
        </div>

        {/* Grid with row labels */}
        <div className="flex">
          {/* Row labels */}
          <div className="flex flex-col gap-1 mr-1">
            {board.map((_, rowIndex) => (
              <div key={rowIndex} className="h-10 w-6 flex items-center justify-center text-sm font-bold text-white">
                {rowLabels[rowIndex] || rowIndex}
              </div>
            ))}
          </div>

          {/* Board grid with ship overlays */}
          <div className="relative">
            {/* Ship Overlays */}
            {placedShips.filter(s => s.coordinates.length > 0).map((ship) => (
              <div 
                key={ship.id} 
                style={getShipStyle(ship)}
                draggable={!disabled && !!onShipDragStart}
                onDragStart={(e) => onShipDragStart?.(ship.id, e)}
                onClick={(e) => {
                  e.stopPropagation();
                  onShipClick?.(ship.id, e);
                }}
                className={`flex items-center justify-center transition-all duration-300 ${!disabled ? 'cursor-grab active:cursor-grabbing hover:brightness-110' : ''} ${highlightedShipId === ship.id ? 'scale-105 z-50 drop-shadow-[0_0_15px_rgba(52,211,153,0.8)]' : ''}`}
              >
                <ShipSprite
                  size={ship.size}
                  orientation={ship.orientation}
                  isPlaced={true}
                  isSelected={highlightedShipId === ship.id}
                  isSunk={ship.sunk}
                  fillContainer={true}
                  draggable={!disabled}
                />
              </div>
            ))}
            
            {/* Grid Cells */}
            <div className="grid gap-1">
              {board.map((row, rowIndex) => (
                <div key={rowIndex} className="flex gap-1">
                  {row.map((cell) => (
                    <button
                      key={`${cell.x}-${cell.y}`}
                      type="button"
                      disabled={disabled || !isMyTurn || cell.state !== 'unknown'}
                      onClick={() => handleCellClick(cell)}
                      onContextMenu={(e) => handleContextMenu(e, cell)}
                      onDragOver={(e) => handleDragOver(e, cell)}
                      onDrop={(e) => handleDrop(e, cell)}
                      className={`${getCellStyle(cell, disabled, isMyTurn)} relative`}
                    >
                      {cell.state === 'hit' && '💥'}
                      {cell.state === 'sunk' && '🔥'}
                      {cell.state === 'miss' && '•'}
                      {cell.lastPlayed && cell.state === 'unknown' && '?'}
                      {flaggedCells?.has(`${cell.x},${cell.y}`) && cell.state === 'unknown' && (
                        <span className="absolute inset-0 flex items-center justify-center text-lg animate-in zoom-in duration-200">
                          🚩
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

