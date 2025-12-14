/**
 * @file MainMenuPage.tsx
 * @author Jan Raška (xraskaj00)
 * 
 * Main entry point for the lobby system navigation.
 */
import { GameCreationPanel } from '@/features/lobby/components/GameCreationPanel';
import { QuickPlayPanel } from '@/features/lobby/components/QuickPlayPanel';
import { LobbyBrowser } from '@/features/lobby/components/LobbyBrowser';
import { HistoryPreview } from '@/features/lobby/components/HistoryPreview';
import { LeaderboardTable } from '@/features/lobby/components/LeaderboardTable';

export function MainMenuPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-brand-mint/40 bg-gradient-to-br from-brand-ocean to-slate-900 px-8 py-10 shadow-xl">
        <p className="text-sm uppercase tracking-[0.4em] text-brand-mint">
          Mission control
        </p>
        <h2 className="mt-2 text-4xl font-bold">Choose your next battle</h2>
        <p className="mt-4 max-w-2xl text-lg text-slate-200">
          Quick matchmaking, join open lobbies, or create your own private game.
        </p>
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <QuickPlayPanel />
        <GameCreationPanel />
      </div>
      <LobbyBrowser />
      <div className="grid gap-6 lg:grid-cols-2">
        <HistoryPreview />
        <LeaderboardTable />
      </div>
    </div>
  );
}
