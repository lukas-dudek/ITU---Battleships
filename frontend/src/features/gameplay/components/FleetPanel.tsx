import { useState, useEffect, useCallback } from 'react';

import type { FleetPlacement } from '@/types/match';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface FleetPanelProps {
  fleet?: FleetPlacement[];
  isDeploymentPhase?: boolean;
  boardSize?: number;
  templateId?: string;
  onFleetChange?: (fleet: FleetPlacement[]) => void;
  onConfirmDeployment?: (fleet: FleetPlacement[]) => void;
}

// Fleet configurations per template type
const FLEET_CONFIGS: Record<string, Array<{ id: string; size: number }>> = {
  standard: [
    { id: 'carrier', size: 5 },
    { id: 'battleship', size: 4 },
    { id: 'cruiser', size: 3 },
    { id: 'submarine', size: 3 },
    { id: 'destroyer', size: 2 },
  ],
  short: [
    { id: 'battleship', size: 4 },
    { id: 'cruiser', size: 3 },
    { id: 'submarine', size: 3 },
    { id: 'destroyer', size: 2 },
  ],
  supershort: [
    { id: 'cruiser', size: 3 },
    { id: 'submarine', size: 2 },
    { id: 'destroyer', size: 2 },
  ],
};

// Create fleet based on template type
const createDefaultFleet = (templateId: string = 'standard'): FleetPlacement[] => {
  const config = FLEET_CONFIGS[templateId] || FLEET_CONFIGS.standard;
  return config.map(ship => ({
    id: ship.id,
    size: ship.size,
    orientation: 'horizontal' as const,
    coordinates: [],
    sunk: false,
  }));
};

// Generate random fleet placement
function generateRandomFleet(boardSize: number = 10, templateId: string = 'standard'): FleetPlacement[] {
  const ships = createDefaultFleet(templateId);
  const occupiedCells = new Set<string>();

  for (const ship of ships) {
    let placed = false;
    let attempts = 0;

    while (!placed && attempts < 100) {
      attempts++;
      const orientation: 'horizontal' | 'vertical' = Math.random() > 0.5 ? 'horizontal' : 'vertical';
      const maxX = orientation === 'horizontal' ? boardSize - ship.size : boardSize - 1;
      const maxY = orientation === 'vertical' ? boardSize - ship.size : boardSize - 1;
      const startX = Math.floor(Math.random() * (maxX + 1));
      const startY = Math.floor(Math.random() * (maxY + 1));

      const coordinates: Array<{ x: number; y: number }> = [];
      let valid = true;

      for (let i = 0; i < ship.size; i++) {
        const x = orientation === 'horizontal' ? startX + i : startX;
        const y = orientation === 'vertical' ? startY + i : startY;
        const key = `${x},${y}`;

        if (occupiedCells.has(key)) {
          valid = false;
          break;
        }
        coordinates.push({ x, y });
      }

      if (valid) {
        ship.orientation = orientation;
        ship.coordinates = coordinates;
        coordinates.forEach(c => occupiedCells.add(`${c.x},${c.y}`));
        placed = true;
      }
    }
  }

  return ships;
}

export function FleetPanel({
  fleet = [],
  isDeploymentPhase = false,
  boardSize = 10,
  templateId = 'standard',
  onFleetChange,
  onConfirmDeployment,
}: FleetPanelProps) {
  const [localFleet, setLocalFleet] = useState<FleetPlacement[]>(() => createDefaultFleet(templateId));
  const [isDeployed, setIsDeployed] = useState(false);
  const [selectedShipId, setSelectedShipId] = useState<string | null>(null);

  // Reinitialize fleet when templateId changes
  useEffect(() => {
    console.log(`🚢 FleetPanel: Reinitializing fleet for template: ${templateId}`);
    setLocalFleet(createDefaultFleet(templateId));
    setIsDeployed(false);
    setSelectedShipId(null);
  }, [templateId]);

  // Use fleet from props if available (during game), otherwise use local fleet
  const displayFleet = fleet.length > 0 ? fleet : localFleet;
  const allShipsPlaced = localFleet.every(s => s.coordinates.length > 0);

  // Notify parent of fleet changes
  useEffect(() => {
    if (isDeploymentPhase && onFleetChange) {
      onFleetChange(localFleet);
    }
  }, [localFleet, isDeploymentPhase, onFleetChange]);

  const handleAutoPlace = useCallback(() => {
    const randomFleet = generateRandomFleet(boardSize, templateId);
    setLocalFleet(randomFleet);
    setSelectedShipId(null);
  }, [boardSize, templateId]);

  const handleConfirm = () => {
    if (onConfirmDeployment && allShipsPlaced) {
      onConfirmDeployment(localFleet);
      setIsDeployed(true);
    }
  };

  const handleShipClick = (shipId: string) => {
    if (!isDeploymentPhase || isDeployed) return;
    setSelectedShipId(selectedShipId === shipId ? null : shipId);
  };

  const handleRotateShip = (shipId: string) => {
    if (!isDeploymentPhase || isDeployed) return;
    setLocalFleet(prev => prev.map(ship => {
      if (ship.id !== shipId) return ship;
      return {
        ...ship,
        orientation: ship.orientation === 'horizontal' ? 'vertical' : 'horizontal',
        coordinates: [], // Reset coordinates when rotating
      };
    }));
  };

  const sunkCount = displayFleet.filter(s => s.sunk).length;
  const totalShips = displayFleet.length;
  const placedCount = localFleet.filter(s => s.coordinates.length > 0).length;

  return (
    <Card
      title="Fleet status"
      description={isDeploymentPhase
        ? `${placedCount}/${totalShips} ships placed`
        : `${totalShips - sunkCount}/${totalShips} ships remaining`}
      actions={
        isDeploymentPhase && !isDeployed ? (
          <button
            type="button"
            onClick={handleAutoPlace}
            className="text-sm font-semibold text-brand-mint hover:text-brand-mint/80"
          >
            Auto arrange
          </button>
        ) : undefined
      }
    >
      <ul className="space-y-2">
        {displayFleet.map((ship) => {
          const isSelected = selectedShipId === ship.id;
          const isPlaced = ship.coordinates.length > 0;

          return (
            <li
              key={ship.id}
              draggable={isDeploymentPhase && !isDeployed}
              onDragStart={(e) => {
                if (isDeploymentPhase && !isDeployed) {
                  e.dataTransfer.setData('text/plain', ship.id);
                  handleShipClick(ship.id); // Also select it visually
                } else {
                  e.preventDefault();
                }
              }}
              onClick={() => handleShipClick(ship.id)}
              className={`flex items-center justify-between rounded-xl border px-4 py-2 text-sm transition-all ${ship.sunk
                ? 'border-red-500/30 bg-red-500/10 text-red-300 line-through cursor-not-allowed'
                : isSelected
                  ? 'border-brand-mint bg-brand-mint/20 text-brand-mint ring-2 ring-brand-mint/50 cursor-grab active:cursor-grabbing'
                  : isPlaced
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400/50 cursor-grab active:cursor-grabbing'
                    : 'border-white/10 bg-white/5 text-slate-200 hover:border-white/30 cursor-grab active:cursor-grabbing'
                }`}
            >
              <span className="flex items-center gap-2">
                {ship.sunk ? '💀' : isPlaced ? '✓' : isSelected ? '👆' : '○'}
                <span className="capitalize">{ship.id}</span>
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase tracking-wide text-slate-400">
                  {ship.size} tiles {ship.sunk && '· SUNK'}
                </span>
                {isDeploymentPhase && !isDeployed && !ship.sunk && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRotateShip(ship.id);
                    }}
                    className="rounded p-1 text-xs hover:bg-white/10"
                    title="Rotate ship"
                  >
                    🔄
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {isDeploymentPhase && !isDeployed && (
        <div className="mt-4 space-y-3">
          {selectedShipId && (
            <p className="text-center text-sm text-brand-mint">
              Click on the grid to place <span className="capitalize font-semibold">{selectedShipId}</span>
            </p>
          )}
          {!selectedShipId && !allShipsPlaced && (
            <p className="text-center text-sm text-slate-400">
              Select a ship above, then click on the grid to place it
            </p>
          )}
          {allShipsPlaced && (
            <Button
              onClick={handleConfirm}
              variant="outline"
              className="w-full"
            >
              Confirm Deployment
            </Button>
          )}
        </div>
      )}

      {isDeployed && isDeploymentPhase && (
        <p className="mt-4 text-center text-sm text-brand-mint">
          ✓ Fleet deployed! Waiting for opponent...
        </p>
      )}
    </Card>
  );
}

// Export helper for GameRoomPage to use
export { createDefaultFleet, generateRandomFleet };
