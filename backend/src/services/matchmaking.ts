import { randomUUID } from 'crypto';
import type { MatchmakingQueueEntry, MatchmakingTicket } from '../types/index.js';

class MatchmakingService {
    private queue: Map<string, MatchmakingQueueEntry> = new Map();
    private matchCheckInterval: NodeJS.Timeout | null = null;

    constructor() {
        // Start background matching process
        this.startMatchmaking();
    }

    // Add player to queue
    addToQueue(
        userId: string,
        variant: string,
        ranked: boolean,
        elo: number,
        allowGuests: boolean,
        isGuest: boolean
    ): MatchmakingTicket {
        const ticketId = randomUUID();

        const entry: MatchmakingQueueEntry = {
            userId,
            variant,
            ranked,
            elo,
            allowGuests,
            isGuest,
            joinedAt: Date.now(),
            ticketId
        };

        this.queue.set(ticketId, entry);

        console.log(`🎮 Player ${userId} joined ${variant} queue (ELO: ${elo}, Ranked: ${ranked}, Guest: ${isGuest}, AllowGuests: ${allowGuests})`);

        return {
            ticketId,
            estimatedWaitSeconds: this.estimateWaitTime(variant, ranked)
        };
    }

    // Remove player from queue
    removeFromQueue(ticketId: string): boolean {
        return this.queue.delete(ticketId);
    }

    // Get queue entry by ticket
    getQueueEntry(ticketId: string): MatchmakingQueueEntry | undefined {
        return this.queue.get(ticketId);
    }

    // Find match for a player
    private findMatch(entry: MatchmakingQueueEntry): MatchmakingQueueEntry | null {
        // console.log(`🔍 Checking match for ${entry.userId} (${entry.variant}, ELO: ${entry.elo})`);

        for (const [ticketId, candidate] of this.queue.entries()) {
            // Skip self
            if (ticketId === entry.ticketId) continue;

            // Must match variant and ranked status
            if (candidate.variant !== entry.variant || candidate.ranked !== entry.ranked) {
                // console.log(`  - Skipping ${candidate.userId}: Variant/Ranked mismatch (${candidate.variant}/${candidate.ranked})`);
                continue;
            }

            // GUEST FILTERING LOGIC
            // 1. If we are a guest, opponent must allow guests
            if (entry.isGuest && !candidate.allowGuests) {
                continue;
            }
            // 2. If opponent is a guest, we must allow guests
            if (candidate.isGuest && !entry.allowGuests) {
                continue;
            }

            // ELO matching (within ±100 for ranked, any for unranked)
            if (entry.ranked) {
                const eloDiff = Math.abs(entry.elo - candidate.elo);
                if (eloDiff > 100) {
                    console.log(`  - Skipping ${candidate.userId}: ELO diff too high (${eloDiff})`);
                    continue;
                }
            }

            // Found a match!
            console.log(`✅ MATCH FOUND: ${entry.userId} vs ${candidate.userId}`);
            return candidate;
        }

        return null;
    }

    // Background process to check for matches
    private startMatchmaking() {
        this.matchCheckInterval = setInterval(() => {
            this.checkForMatches();
        }, 2000); // Check every 2 seconds
    }

    private checkForMatches() {
        const entries = Array.from(this.queue.values());

        for (const entry of entries) {
            const match = this.findMatch(entry);

            if (match) {
                // Remove both players from queue
                this.queue.delete(entry.ticketId);
                this.queue.delete(match.ticketId);

                // Emit match found event (will be handled by socket)
                console.log(`✅ Match found: ${entry.userId} vs ${match.userId}`);

                // The actual game creation will be handled by the socket handler
                // We just emit an event that these two players should be matched
                this.emitMatchFound(entry, match);
            }

            // Remove players who have been waiting too long (60 seconds)
            if (Date.now() - entry.joinedAt > 60000) {
                this.queue.delete(entry.ticketId);
                console.log(`⏰ Timeout: Removed ${entry.userId} from queue`);
            }
        }
    }

    // This will be called by socket handler to register match callbacks
    private matchFoundCallbacks: Array<(p1: MatchmakingQueueEntry, p2: MatchmakingQueueEntry) => void> = [];

    onMatchFound(callback: (p1: MatchmakingQueueEntry, p2: MatchmakingQueueEntry) => void) {
        this.matchFoundCallbacks.push(callback);
    }

    private emitMatchFound(p1: MatchmakingQueueEntry, p2: MatchmakingQueueEntry) {
        this.matchFoundCallbacks.forEach(cb => cb(p1, p2));
    }

    // Estimate wait time based on queue size
    private estimateWaitTime(variant: string, ranked: boolean): number {
        const queueSize = Array.from(this.queue.values()).filter(
            e => e.variant === variant && e.ranked === ranked
        ).length;

        // Simple estimation: 10 seconds per player in queue
        return Math.max(5, queueSize * 10);
    }

    // Cleanup
    stop() {
        if (this.matchCheckInterval) {
            clearInterval(this.matchCheckInterval);
        }
    }
}

// Singleton instance
export const matchmakingService = new MatchmakingService();
