import { randomUUID } from 'crypto';
import { queries } from '../db/database.js';
import { validateFleetPlacement } from '../utils/validators.js';
import { calculateEloChange } from '../utils/eloCalculator.js';
import type {
    ActiveGame,
    FleetPlacement,
    BoardCell,
    MatchState,
    ChatMessageWithSender
} from '../types/index.js';

class GameEngine {
    private activeGames: Map<string, ActiveGame> = new Map();

    // Create a new game
    createGame(
        templateId: string,
        player1Id: string,
        player2Id: string
    ): string {
        const template: any = queries.getTemplateById.get(templateId);
        if (!template) {
            throw new Error('Invalid template');
        }

        const gameId = randomUUID();
        const game: ActiveGame = {
            id: gameId,
            templateId,
            player1Id,
            player2Id,
            currentTurnPlayerId: player1Id, // Player 1 goes first
            status: 'deploying',
            boardSize: template.board_size,
            timePerTurn: template.time_per_turn_seconds,
            turnStartTime: Date.now(),
            player1Shots: [],
            player2Shots: [],
            createdAt: new Date().toISOString(),
            chatMessages: []
        };

        this.activeGames.set(gameId, game);

        // Save to database
        queries.createGame.run(gameId, templateId, player1Id, player2Id, game.createdAt);

        console.log(`🎮 Game created: ${gameId}`);
        return gameId;
    }

    // Get game by ID
    getGame(gameId: string): ActiveGame | undefined {
        return this.activeGames.get(gameId);
    }

    // Place fleet for a player
    placeFleet(
        gameId: string,
        playerId: string,
        fleet: Array<{
            id: string;
            start: { x: number; y: number };
            orientation: 'horizontal' | 'vertical';
            size: number;
        }>
    ): { success: boolean; error?: string } {
        const game = this.activeGames.get(gameId);
        if (!game) {
            return { success: false, error: 'Game not found' };
        }

        if (game.status !== 'deploying') {
            return { success: false, error: 'Game is not in deployment phase' };
        }

        // Get expected ship sizes from template
        const template: any = queries.getTemplateById.get(game.templateId);
        const shipSizes: number[] = JSON.parse(template.ship_sizes);

        // Validate fleet
        const validation = validateFleetPlacement(fleet, game.boardSize, shipSizes);
        if (!validation.valid) {
            return { success: false, error: validation.error };
        }

        // Convert to FleetPlacement format
        const fleetPlacements: FleetPlacement[] = fleet.map(ship => ({
            id: ship.id,
            size: ship.size,
            orientation: ship.orientation,
            coordinates: Array.from({ length: ship.size }, (_, i) => ({
                x: ship.orientation === 'horizontal' ? ship.start.x + i : ship.start.x,
                y: ship.orientation === 'vertical' ? ship.start.y + i : ship.start.y
            })),
            sunk: false
        }));

        // Save fleet
        if (playerId === game.player1Id) {
            game.player1Fleet = fleetPlacements;
        } else if (playerId === game.player2Id) {
            game.player2Fleet = fleetPlacements;
        } else {
            return { success: false, error: 'Player not in this game' };
        }

        // If both players have placed fleets, start the game
        if (game.player1Fleet && game.player2Fleet) {
            game.status = 'in-progress';
            game.turnStartTime = Date.now();
            console.log(`▶️ Game ${gameId} started`);
        }

        return { success: true };
    }

    // Fire a shot
    fireShot(
        gameId: string,
        playerId: string,
        coordinates: { x: number; y: number }
    ): {
        success: boolean;
        hit: boolean;
        sunk: boolean;
        shipId?: string;
        gameOver: boolean;
        winnerId?: string;
        error?: string;
    } {
        const game = this.activeGames.get(gameId);
        if (!game) {
            return { success: false, hit: false, sunk: false, gameOver: false, error: 'Game not found' };
        }

        if (game.status !== 'in-progress') {
            return { success: false, hit: false, sunk: false, gameOver: false, error: 'Game is not in progress' };
        }

        if (game.currentTurnPlayerId !== playerId) {
            return { success: false, hit: false, sunk: false, gameOver: false, error: 'Not your turn' };
        }

        // Determine opponent's fleet
        const opponentFleet = playerId === game.player1Id ? game.player2Fleet! : game.player1Fleet!;
        const playerShots = playerId === game.player1Id ? game.player1Shots : game.player2Shots;

        // Check if already shot at this location
        const alreadyShot = playerShots.some(s => s.x === coordinates.x && s.y === coordinates.y);
        if (alreadyShot) {
            return { success: false, hit: false, sunk: false, gameOver: false, error: 'Already shot at this location' };
        }

        // Check for hit
        let hit = false;
        let sunkShipId: string | undefined;

        for (const ship of opponentFleet) {
            const hitCoord = ship.coordinates.find(c => c.x === coordinates.x && c.y === coordinates.y);
            if (hitCoord) {
                hit = true;

                // Check if ship is now sunk
                const allHits = ship.coordinates.every(coord =>
                    playerShots.some(s => s.x === coord.x && s.y === coord.y && s.hit) ||
                    (coord.x === coordinates.x && coord.y === coordinates.y)
                );

                if (allHits) {
                    ship.sunk = true;
                    sunkShipId = ship.id;
                }
                break;
            }
        }

        // Record shot
        playerShots.push({ x: coordinates.x, y: coordinates.y, hit });

        // Check for game over
        const allShipsSunk = opponentFleet.every(ship => ship.sunk);
        let gameOver = false;
        let winnerId: string | undefined;

        if (allShipsSunk) {
            gameOver = true;
            winnerId = playerId;
            game.status = 'finished';
            game.winnerId = winnerId;

            // Save game results
            this.finalizeGame(gameId);
        } else if (!hit) {
            // Miss: Switch turns
            game.currentTurnPlayerId = playerId === game.player1Id ? game.player2Id : game.player1Id;
            game.turnStartTime = Date.now();
        } else {
            // Hit: Keep turn and reset timer
            game.turnStartTime = Date.now();
        }

        return {
            success: true,
            hit,
            sunk: !!sunkShipId,
            shipId: sunkShipId,
            gameOver,
            winnerId
        };
    }

    // Add chat message
    addChatMessage(gameId: string, playerId: string, message: string): ChatMessageWithSender | null {
        const game = this.activeGames.get(gameId);
        if (!game) return null;

        const chatMessage: ChatMessageWithSender = {
            id: randomUUID(),
            senderId: playerId,
            sentAt: new Date().toISOString(),
            body: message
        };

        game.chatMessages.push(chatMessage);
        return chatMessage;
    }

    // Get match state for a specific player
    getMatchState(gameId: string, playerId: string): MatchState | null {
        const game = this.activeGames.get(gameId);
        if (!game) return null;

        const isPlayer1 = playerId === game.player1Id;
        const ownFleet = isPlayer1 ? game.player1Fleet : game.player2Fleet;
        const opponentFleet = isPlayer1 ? game.player2Fleet : game.player1Fleet;
        const ownShots = isPlayer1 ? game.player1Shots : game.player2Shots;
        const opponentShots = isPlayer1 ? game.player2Shots : game.player1Shots;

        // Build own board
        const ownBoard = this.buildBoard(game.boardSize, ownFleet || [], opponentShots);

        // Build opponent board (only show hits/misses)
        const opponentBoard = this.buildOpponentBoard(game.boardSize, ownShots, opponentFleet || []);

        const state: MatchState = {
            id: gameId,
            templateId: game.templateId,
            status: game.status,
            currentTurn: game.currentTurnPlayerId === playerId ? 'self' : 'opponent',
            timerSeconds: Math.max(0, game.timePerTurn - Math.floor((Date.now() - game.turnStartTime) / 1000)),
            boardSize: game.boardSize,
            ownBoard,
            opponentBoard,
            fleet: ownFleet || [],
            opponentFleetEstimate: opponentFleet?.filter(s => s.sunk) || [],
            opponentReady: !!opponentFleet && opponentFleet.length > 0,
            chatEnabled: true,
            winnerId: game.winnerId
        };

        return state;
    }

    // Build board with ships and shots
    private buildBoard(size: number, fleet: FleetPlacement[], shots: Array<{ x: number; y: number; hit: boolean }>): BoardCell[][] {
        const board: BoardCell[][] = Array.from({ length: size }, (_, y) =>
            Array.from({ length: size }, (_, x) => ({
                x,
                y,
                state: 'unknown' as const
            }))
        );

        // Place ships
        for (const ship of fleet) {
            for (const coord of ship.coordinates) {
                board[coord.y][coord.x].state = 'ship';
            }
        }

        // Apply shots
        for (const shot of shots) {
            if (shot.hit) {
                const ship = fleet.find(s => s.coordinates.some(c => c.x === shot.x && c.y === shot.y));
                board[shot.y][shot.x].state = ship?.sunk ? 'sunk' : 'hit';
            } else {
                board[shot.y][shot.x].state = 'miss';
            }
        }

        return board;
    }

    // Build opponent board (only show shots)
    private buildOpponentBoard(size: number, shots: Array<{ x: number; y: number; hit: boolean }>, fleet: FleetPlacement[]): BoardCell[][] {
        const board: BoardCell[][] = Array.from({ length: size }, (_, y) =>
            Array.from({ length: size }, (_, x) => ({
                x,
                y,
                state: 'unknown' as const
            }))
        );

        // Only show shots
        for (const shot of shots) {
            if (shot.hit) {
                const ship = fleet.find(s => s.coordinates.some(c => c.x === shot.x && c.y === shot.y));
                board[shot.y][shot.x].state = ship?.sunk ? 'sunk' : 'hit';
            } else {
                board[shot.y][shot.x].state = 'miss';
            }
        }

        return board;
    }

    // Finalize game and update database
    private finalizeGame(gameId: string) {
        const game = this.activeGames.get(gameId);
        if (!game || !game.winnerId) return;

        const duration = Math.floor((Date.now() - new Date(game.createdAt).getTime()) / 1000);

        const p1Shots = game.player1Shots.length;
        const p2Shots = game.player2Shots.length;
        const p1Hits = game.player1Shots.filter(s => s.hit).length;
        const p2Hits = game.player2Shots.filter(s => s.hit).length;
        const p1ShipsSunk = game.player2Fleet?.filter(s => s.sunk).length || 0;
        const p2ShipsSunk = game.player1Fleet?.filter(s => s.sunk).length || 0;
        const turns = Math.max(p1Shots, p2Shots);

        // Update game in database
        queries.updateGameStats.run(
            p1Shots, p2Shots, p1Hits, p2Hits,
            p1ShipsSunk, p2ShipsSunk, turns, duration,
            game.winnerId, new Date().toISOString(), gameId
        );

        // Update ELO ratings
        const winner: any = queries.getUserById.get(game.winnerId);
        const loserId = game.winnerId === game.player1Id ? game.player2Id : game.player1Id;
        const loser: any = queries.getUserById.get(loserId);

        if (winner && loser) {
            const winnerGames: any[] = queries.getGamesByUser.all(winner.id, winner.id, 1000) as any[];
            const { newWinnerElo, newLoserElo } = calculateEloChange(
                winner.elo,
                loser.elo,
                winnerGames.length
            );

            queries.updateUserElo.run(newWinnerElo, winner.id);
            queries.updateUserElo.run(newLoserElo, loser.id);

            console.log(`🏆 Game ${gameId} finished. Winner: ${winner.nickname} (${winner.elo} → ${newWinnerElo})`);
        }

        // Remove from active games after a delay
        setTimeout(() => {
            this.activeGames.delete(gameId);
        }, 60000); // Keep for 1 minute for final state retrieval
    }

    // Force switch turns (e.g. on timeout)
    switchTurn(gameId: string): { success: boolean; nextPlayerId?: string; error?: string } {
        const game = this.activeGames.get(gameId);
        if (!game) {
            return { success: false, error: 'Game not found' };
        }

        if (game.status !== 'in-progress') {
            return { success: false, error: 'Game is not in progress' };
        }

        // Switch turns
        game.currentTurnPlayerId = game.currentTurnPlayerId === game.player1Id ? game.player2Id : game.player1Id;
        game.turnStartTime = Date.now();

        console.log(`⌛ Turn timeout: switched to ${game.currentTurnPlayerId} in game ${gameId}`);
        return { success: true, nextPlayerId: game.currentTurnPlayerId };
    }
}

export const gameEngine = new GameEngine();
