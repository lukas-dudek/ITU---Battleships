/**
 * Calculate new ELO ratings for two players after a match
 * @param winnerElo Current ELO of the winner
 * @param loserElo Current ELO of the loser
 * @param winnerGamesPlayed Number of games the winner has played
 * @returns New ELO ratings for both players
 */
export function calculateEloChange(
    winnerElo: number,
    loserElo: number,
    winnerGamesPlayed: number
): { newWinnerElo: number; newLoserElo: number } {
    // K-factor: higher for new players, lower for experienced players
    const kFactor = winnerGamesPlayed < 30 ? 40 : 20;

    // Expected score calculation
    const expectedWinner = 1 / (1 + Math.pow(10, (loserElo - winnerElo) / 400));
    const expectedLoser = 1 / (1 + Math.pow(10, (winnerElo - loserElo) / 400));

    // Actual scores (1 for win, 0 for loss)
    const actualWinner = 1;
    const actualLoser = 0;

    // Calculate new ratings
    const newWinnerElo = Math.round(winnerElo + kFactor * (actualWinner - expectedWinner));
    const newLoserElo = Math.round(loserElo + kFactor * (actualLoser - expectedLoser));

    return {
        newWinnerElo: Math.max(100, newWinnerElo), // Minimum ELO of 100
        newLoserElo: Math.max(100, newLoserElo)
    };
}
