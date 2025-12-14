/**
 * @file ShipDock.tsx
 * @author Lukáš Dudek (xdudekl00)
 * 
 * Component for dragging ships during placement.
 */
import { useState } from 'react';
import type { FleetPlacement } from '@/types/match';
import { ShipSprite } from './ShipSprite';
import { Button } from '@/components/ui/Button';

interface ShipDockProps {
  fleet: FleetPlacement[];
  onDragStart: (shipId: string, e: React.DragEvent) => void;
  onRotate: (shipId: string) => void;
  selectedShipId: string | null;
  disabled?: boolean;
  onConfirm?: () => void;
  onRandomize?: () => void;
  onShipHover?: (shipId: string | null) => void;
  onReturnToDock?: (shipId: string) => void;
}

/**
 * Visual dock showing available ships that can be dragged onto the board.
 * Ships are displayed as SVG graphics in a vertical list.
 */
export function ShipDock({
  fleet,
  onDragStart,
  onRotate,
  selectedShipId,
  disabled = false,
  onConfirm,
  onRandomize,
  onShipHover,
  onReturnToDock,
}: ShipDockProps) {
  // Separate placed and unplaced ships
  const unplacedShips = fleet.filter(s => s.coordinates.length === 0 && !s.sunk);
  const placedShips = fleet.filter(s => s.coordinates.length > 0 && !s.sunk);
  const allPlaced = unplacedShips.length === 0 && placedShips.length > 0;

  // Local state for confirmation loading
  const [isConfirmed, setIsConfirmed] = useState(false);

  const handleConfirmClick = () => {
    if (onConfirm) {
      setIsConfirmed(true);
      onConfirm();
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // Allow dropping
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const shipId = e.dataTransfer.getData('text/plain');
    if (shipId && onReturnToDock && !disabled && !isConfirmed) {
      onReturnToDock(shipId);
    }
  };


  return (
    <div
      className={`rounded-2xl border border-white/10 bg-slate-800/80 p-4 h-full flex flex-col transition-colors ${onReturnToDock && !disabled ? 'border-dashed hover:border-brand-mint/30 hover:bg-slate-800/90' : ''}`}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <h3 className="mb-4 text-center text-xl font-bold uppercase tracking-wider text-white flex-none">
        Ships
      </h3>

      {/* Unplaced ships - available to drag */}
      <div className="rounded-xl bg-blue-600/40 p-4 flex-1 overflow-y-auto mb-4 custom-scrollbar">
        <div className="flex flex-col gap-4 items-center min-h-min">
          {unplacedShips.map((ship) => {
            const isSelected = selectedShipId === ship.id;
            return (
              <div
                key={ship.id}
                draggable={!disabled && !isConfirmed}
                onDragStart={(e) => !disabled && !isConfirmed && onDragStart(ship.id, e)}
                onDoubleClick={() => !disabled && !isConfirmed && onRotate(ship.id)}
                onMouseEnter={() => onShipHover?.(ship.id)}
                onMouseLeave={() => onShipHover?.(null)}
                className={`
                  relative cursor-grab active:cursor-grabbing transition-all p-2 rounded-lg
                  ${isSelected ? 'bg-brand-mint/30 scale-105' : 'hover:scale-105 hover:bg-white/10'}
                  ${(disabled || isConfirmed) ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}
                `}
                title={`${ship.size} tiles - Double-click to rotate`}
              >
                <ShipSprite
                  size={ship.size}
                  orientation={ship.orientation}
                  isSelected={isSelected}
                  scale={2}
                  className="drop-shadow-lg"
                />
                {/* Size label */}
                <span className="absolute -top-1 -right-1 text-xs bg-slate-700 text-white rounded-full w-5 h-5 flex items-center justify-center font-bold">
                  {ship.size}
                </span>
              </div>
            );
          })}

          {/* Actions */}
          <div className="flex flex-col items-center w-full gap-3 py-4 mt-auto">
            {onRandomize && !isConfirmed && (
              <Button
                onClick={onRandomize}
                variant="secondary"
                className="w-full gap-2 border-dashed border-white/30 hover:border-white/60 hover:bg-white/10"
                size="sm"
                disabled={disabled}
              >
                🎲 {allPlaced ? 'Re-roll' : 'Randomly Arrange'}
              </Button>
            )}

            {allPlaced && (
              <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
                <p className="text-sm text-brand-mint font-semibold text-center mb-3">
                  ✓ All ships placed!
                </p>

                {onConfirm && (
                  <Button
                    onClick={handleConfirmClick}
                    disabled={isConfirmed || disabled}
                    className={`w-full py-6 text-lg shadow-lg font-bold transition-all
                      ${isConfirmed
                        ? 'bg-slate-700 text-slate-300 shadow-none scale-95 cursor-wait'
                        : 'shadow-brand-mint/20 hover:scale-105 bg-brand-mint text-slate-900'}
                    `}
                  >
                    {isConfirmed ? (
                      <span className="flex items-center gap-2">
                        ⏳ Ready & Waiting...
                      </span>
                    ) : (
                      'Confirm Orders'
                    )}
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 text-sm text-slate-300 text-center space-y-1">
        <p>🖱️ Drag ships to grid</p>
        <p>🔄 Double-click to rotate</p>
      </div>
    </div>
  );
}

