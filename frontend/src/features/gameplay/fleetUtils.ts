/**
 * @file fleetUtils.ts
 * @author Lukáš Dudek (xdudekl00)
 * 
 * Utilities for fleet generation and placement.
 */
import type { FleetPlacement } from '@/types/match';

// Fleet configurations per template type
export const FLEET_CONFIGS: Record<string, Array<{ id: string; size: number }>> = {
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
export const createDefaultFleet = (templateId: string = 'standard'): FleetPlacement[] => {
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
export function generateRandomFleet(boardSize: number = 10, templateId: string = 'standard'): FleetPlacement[] {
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
