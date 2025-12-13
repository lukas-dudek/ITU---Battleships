import { useEffect, useState } from 'react';

import { Card } from '@/components/ui/Card';
import { api } from '@/lib/api';
import type { GameHistoryEntry } from '@/types/user';

export function HistoryPage() {
  const [history, setHistory] = useState<GameHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.stats
      .fetchHistory()
      .then(setHistory)
      .catch((error) => {
        console.warn('Failed to fetch history:', error);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm uppercase tracking-[0.4em] text-brand-mint">
          Mission logs
        </p>
        <h2 className="text-3xl font-bold text-white">Game history</h2>
        <p className="max-w-2xl text-sm text-slate-300">
          Review your past battles, accuracy, and opponents.
        </p>
      </header>
      <Card title="Filters">
        <div className="grid gap-4 md:grid-cols-3">
          {['Variant', 'Opponent', 'Date range'].map((filter) => (
            <div
              key={filter}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-5 text-sm text-slate-400"
            >
              {filter} (coming soon)
            </div>
          ))}
        </div>
      </Card>

      {loading ? (
        <Card title="Loading...">
          <div className="py-8 text-center text-slate-400">
            Loading your game history...
          </div>
        </Card>
      ) : history.length === 0 ? (
        <Card title="No games yet">
          <div className="py-8 text-center text-slate-400">
            Play your first match to see your history here!
          </div>
        </Card>
      ) : (
        <Card title={`${history.length} games`}>
          <ul className="space-y-3">
            {history.map((match) => (
              <li
                key={match.id}
                className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3 text-sm"
              >
                <div className="flex-1">
                  <p className="font-semibold text-white">{match.opponentName}</p>
                  <p className="text-xs text-slate-400">
                    {new Date(match.date).toLocaleString()} · {match.turns} turns · {Math.floor(match.duration / 60)}m {match.duration % 60}s
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right text-xs">
                    <p className="text-slate-300">{match.accuracy}% accuracy</p>
                    <p className="text-slate-400">{match.shipsSunk} ships sunk</p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${match.result === 'win'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-red-500/20 text-red-300'
                      }`}
                  >
                    {match.result.toUpperCase()}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
