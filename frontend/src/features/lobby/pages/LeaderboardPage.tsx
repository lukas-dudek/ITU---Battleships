/**
 * @file LeaderboardPage.tsx
 * @author Jan Raška (xraskaj00)
 * 
 * Page displaying the global leaderboard.
 */
import { LeaderboardTable } from '@/features/lobby/components/LeaderboardTable';

export function LeaderboardPage() {
  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm uppercase tracking-[0.4em] text-brand-mint">
          Competitive intel
        </p>
        <h2 className="text-3xl font-bold text-white">Global leaderboard</h2>
        <p className="max-w-2xl text-sm text-slate-300">
          Compare ELO, win rates, and streaks. The data model matches the
          backend contract so integration is straightforward.
        </p>
      </header>
      <LeaderboardTable />
    </div>
  );
}
