// Email validation
export function isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Password validation
export function isValidPassword(password: string): boolean {
    return password.length >= 6;
}

// Nickname validation
export function isValidNickname(nickname: string): boolean {
    return nickname.length >= 3 && nickname.length <= 20;
}

// Coordinate validation
export function isValidCoordinate(x: number, y: number, boardSize: number): boolean {
    return x >= 0 && x < boardSize && y >= 0 && y < boardSize;
}

// Fleet validation
export function validateFleetPlacement(
    fleet: Array<{
        id: string;
        start: { x: number; y: number };
        orientation: 'horizontal' | 'vertical';
        size: number;
    }>,
    boardSize: number,
    expectedShipSizes: number[]
): { valid: boolean; error?: string } {
    // Check if all required ships are present
    const sizes = fleet.map(ship => ship.size).sort((a, b) => b - a);
    const expected = [...expectedShipSizes].sort((a, b) => b - a);

    if (JSON.stringify(sizes) !== JSON.stringify(expected)) {
        return { valid: false, error: 'Invalid ship configuration' };
    }

    // Track occupied cells
    const occupied = new Set<string>();

    for (const ship of fleet) {
        const cells: string[] = [];

        for (let i = 0; i < ship.size; i++) {
            const x = ship.orientation === 'horizontal' ? ship.start.x + i : ship.start.x;
            const y = ship.orientation === 'vertical' ? ship.start.y + i : ship.start.y;

            // Check bounds
            if (!isValidCoordinate(x, y, boardSize)) {
                return { valid: false, error: `Ship ${ship.id} is out of bounds` };
            }

            const cellKey = `${x},${y}`;

            // Check overlap
            if (occupied.has(cellKey)) {
                return { valid: false, error: `Ships overlap at (${x}, ${y})` };
            }

            cells.push(cellKey);
        }

        // Mark cells as occupied
        cells.forEach(cell => occupied.add(cell));
    }

    return { valid: true };
}
