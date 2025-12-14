import { useState, useEffect, useCallback } from 'react';

import type { FleetPlacement } from '@/types/match';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ShipSprite } from './ShipSprite';

interface FleetPanelProps {
  fleet?: FleetPlacement[];
  isDeploymentPhase?: boolean;
  boardSize?: number;
  templateId?: string;
  onFleetChange?: (fleet: FleetPlacement[]) => void;
  onConfirmDeployment?: (fleet: FleetPlacement[]) => void;
  onShipHover?: (shipId: string | null) => void;
}

// Ship names database
const SHIP_NAMES: Record<number, string[]> = {
  3: [ // Capital Ships
    "Yamato", "Musashi", "Bismarck", "Tirpitz", "Iowa", "Missouri", 
    "Jersey", "Wisconsin", "Enterprise", "Yorktown", "Hornet", 
    "Midway", "Shinano", "Vanguard", "Richelieu", "Bart", 
    "Roma", "Littorio", "Hood", "K. George V", "Wales",
    "Warspite", "Nelson", "Rodney", "Nagato", "Mutsu", "Fuso"
  ],
  2: [ // Cruisers
    "Eugen", "Hipper", "Blücher", "Indy", "Portland",
    "Belfast", "Edinburgh", "Sheffield", "Mogami", "Mikuma", "Suzuya",
    "Kumano", "Takao", "Atago", "Maya", "Chōkai", "Exeter", "Ajax",
    "Achilles", "Graf Spee", "Houston", "Minne", "S. Fran",
    "Wichita", "Baltimore", "Helena", "Cleveland", "Atlanta"
  ],
  1: [ // Destroyers/Subs
    "Fletcher", "Johnston", "Hoel", "Heermann", "Roberts", 
    "Gato", "Balao", "Tang", "U-96", "U-47", "U-99", "U-505", 
    "Z1", "Z23", "Shimakaze", "Yukikaze", "Akizuki", "Laffey", 
    "Jervis", "Nubian", "Eskimo", "Glowworm", "Vampire", "Voyager",
    "Ayanami", "Yuudachi", "Shigure", "Hibiki"
  ]
};

// Fleet configurations (Templates)
const FLEET_TEMPLATES: Record<string, number[]> = {
  standard: [3, 3, 2, 2, 1, 1],
  short: [3, 2, 2, 1],
  supershort: [3, 2, 1],
};

const getRandomShipName = (size: number, usedNames: Set<string>): string => {
  const pool = SHIP_NAMES[size] || SHIP_NAMES[1];
  const available = pool.filter(name => !usedNames.has(name));
  
  if (available.length === 0) {
    return `${size === 3 ? 'Battleship' : size === 2 ? 'Cruiser' : 'Destroyer'} ${Math.floor(Math.random() * 1000)}`;
  }
  
  const randomIndex = Math.floor(Math.random() * available.length);
  return available[randomIndex];
};

// Create fleet based on template type
const createDefaultFleet = (templateId: string = 'standard'): FleetPlacement[] => {
  const sizes = FLEET_TEMPLATES[templateId] || FLEET_TEMPLATES.standard;
  const usedNames = new Set<string>();

  return sizes.map(size => {
    const name = getRandomShipName(size, usedNames);
    usedNames.add(name);
    return {
      id: name,
      size: size,
      orientation: 'horizontal' as const,
      coordinates: [],
      sunk: false,
    };
  });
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

// Fill remaining unplaced ships randomly
function fillFleetPlacement(currentFleet: FleetPlacement[], boardSize: number = 10): FleetPlacement[] {
  // Clone fleet to avoid mutation
  const fleet = JSON.parse(JSON.stringify(currentFleet));
  const occupiedCells = new Set<string>();

  // Mark occupied cells from already placed ships
  for (const ship of fleet) {
    if (ship.coordinates.length > 0) {
      ship.coordinates.forEach((c: { x: number; y: number }) => occupiedCells.add(`${c.x},${c.y}`));
    }
  }

  // Place unplaced ships
  for (const ship of fleet) {
    if (ship.coordinates.length > 0) continue;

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

  return fleet;
}

export function FleetPanel({
  fleet = [],
  isDeploymentPhase = false,
  boardSize = 10,
  templateId = 'standard',
  onFleetChange,
  onConfirmDeployment,
  onShipHover,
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

  // Helper to get deterministic name for server ships
  const getDisplayShipName = (id: string, size: number) => {
    // If id doesn't look like "ship...", assumes it's already a custom name
    if (!id.toLowerCase().startsWith('ship')) return id;

    // Deterministic mapping based on ID string chars
    // This ensures "ship1a" always maps to the same name in the list
    const sum = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const pool = SHIP_NAMES[size] || SHIP_NAMES[1];
    return pool[sum % pool.length];
  };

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
          const displayName = getDisplayShipName(ship.id, ship.size);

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
              onMouseEnter={() => onShipHover?.(ship.id)}
              onMouseLeave={() => onShipHover?.(null)}
              className={`relative flex flex-col items-center gap-1 rounded-xl border p-2 text-sm transition-all ${ship.sunk
                ? 'border-red-500/30 bg-red-500/10 text-red-300 line-through cursor-not-allowed'
                : isSelected
                  ? 'border-brand-mint bg-brand-mint/20 text-brand-mint ring-2 ring-brand-mint/50 cursor-grab active:cursor-grabbing'
                  : isPlaced
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400/50 cursor-grab active:cursor-grabbing'
                    : 'border-white/10 bg-white/5 text-slate-200 hover:border-white/30 cursor-grab active:cursor-grabbing'
                }`}
            >
              {/* Top: Name & Status */}
              <div className="flex items-center gap-2">
                {ship.sunk && <span className="text-red-400">💀</span>}
                {isPlaced && !ship.sunk && <span className="text-emerald-400">✓</span>}
                <span className="capitalize font-bold text-base tracking-wide">{displayName}</span>
              </div>

              {/* Mid: Ship Sprite */}
              <ShipSprite
                size={ship.size}
                orientation="horizontal"
                isSelected={isSelected}
                isPlaced={isPlaced}
                isSunk={ship.sunk}
                className="h-10 w-32" 
              />

              {/* Bottom: Info & Controls */}
              <div className="w-full flex items-center justify-between px-1 text-xs text-slate-400 uppercase tracking-wider font-semibold">
                <span>{ship.size} tiles</span>
                
                {isDeploymentPhase && !isDeployed && !ship.sunk ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRotateShip(ship.id);
                    }}
                    className="flex items-center gap-1 rounded bg-white/10 px-2 py-1 hover:bg-white/20 hover:text-white transition-colors"
                  >
                    <span>Rotate</span>
                    <span>🔄</span>
                  </button>
                ) : (
                  <span>{ship.sunk ? 'Lost' : 'Ready'}</span>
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
              Click on the grid to place <span className="capitalize font-semibold">{getDisplayShipName(selectedShipId, localFleet.find(s=>s.id === selectedShipId)?.size || 1)}</span>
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
export { createDefaultFleet, generateRandomFleet, fillFleetPlacement };
