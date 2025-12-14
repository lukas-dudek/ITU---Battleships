/**
 * @file StatsHistoryPage.tsx
 * @author Lukáš Dudek (xdudekl00)
 * 
 * Detailed match history and statistics page.
 */
import { useState, useEffect } from 'react';
import { useAuth } from '@/providers/AuthProvider';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/feedback/EmptyState';
import { api } from '@/lib/api';
import type { GameHistoryEntry } from '@/types/user';

type FilterVariant = 'all' | 'wins' | 'losses';
type SortOption = 'date' | 'accuracy' | 'turns';

export function StatsHistoryPage() {
  const { user } = useAuth();
  const [games, setGames] = useState<GameHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterVariant>('all');
  const [sortBy, setSortBy] = useState<SortOption>('date');

  useEffect(() => {
    if (user) {
      loadGames();
    }
  }, [user]);

  const loadGames = async () => {
    try {
      const history = await api.stats.fetchHistory();
      setGames(history);
    } catch (error) {
      console.error('Failed to load games:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredGames = games
    .filter(game => {
      if (filter === 'wins') return game.result === 'win';
      if (filter === 'losses') return game.result === 'loss';
      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'date':
          return new Date(b.date).getTime() - new Date(a.date).getTime();
        case 'accuracy':
          return b.accuracy - a.accuracy;
        case 'turns':
          return a.turns - b.turns;
        default:
          return 0;
      }
    });

  if (!user) {
    return (
      <EmptyState
        title="Authentication required"
        description="Please log in to view your match history."
      />
    );
  }

  if (loading) {
    return (
      <Card title="Loading match history..." description="Please wait">
        <div className="animate-pulse space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-24 bg-slate-800 rounded" />
          ))}
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card
        title="Match history filters"
        description="Once connected, this block hosts variant/date/opponent filters."
      >
        <div className="grid gap-4 md:grid-cols-2">
          {/* Filter by result */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Result Filter
            </label>
            <div className="flex gap-2">
              {(['all', 'wins', 'losses'] as FilterVariant[]).map((variant) => (
                <button
                  key={variant}
                  onClick={() => setFilter(variant)}
                  className={`px-4 py-2 rounded-lg border transition-colors ${filter === variant
                      ? 'bg-brand-mint text-slate-900 border-brand-mint font-bold'
                      : 'bg-slate-900/60 text-slate-300 border-white/10 hover:border-white/20'
                    }`}
                >
                  {variant.charAt(0).toUpperCase() + variant.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Sort by */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Sort By
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full rounded-lg border border-white/10 bg-slate-900/80 px-4 py-2 text-white focus:border-brand-mint focus:outline-none"
            >
              <option value="date">Date (Newest First)</option>
              <option value="accuracy">Accuracy (Highest First)</option>
              <option value="turns">Turns (Fewest First)</option>
            </select>
          </div>
        </div>
      </Card>

      {filteredGames.length === 0 ? (
        <EmptyState
          title="No matches found"
          description="No games match your current filters. Try adjusting the criteria or play some games!"
        />
      ) : (
        <Card
          title={`Match History (${filteredGames.length} games)`}
          description="Click on any match to view detailed stats."
        >
          <div className="space-y-3">
            {filteredGames.map((game) => (
              <div
                key={game.id}
                className="rounded-lg border border-white/10 bg-slate-900/60 p-4 hover:bg-slate-900/80 transition-colors cursor-pointer"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${game.result === 'win'
                            ? 'bg-green-500/20 text-green-400'
                            : 'bg-red-500/20 text-red-400'
                          }`}
                      >
                        {game.result}
                      </span>
                      <span className="text-white font-medium">
                        vs {game.opponentName}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-slate-400">Accuracy:</span>
                        <span className="ml-2 text-white font-semibold">
                          {game.accuracy}%
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">Turns:</span>
                        <span className="ml-2 text-white font-semibold">
                          {game.turns}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">Ships:</span>
                        <span className="ml-2 text-white font-semibold">
                          {game.shipsSunk}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">Score:</span>
                        <span className="ml-2 text-brand-mint font-semibold">
                          {game.score}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right text-sm text-slate-400">
                    {new Date(game.date).toLocaleDateString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
