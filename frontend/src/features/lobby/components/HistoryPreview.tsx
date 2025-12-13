import { useEffect, useState } from 'react';

import { Card } from '@/components/ui/Card';
import { api } from '@/lib/api';
import type { GameHistoryEntry } from '@/types/user';

export function HistoryPreview() {
  const [matches, setMatches] = useState<GameHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.stats
      .fetchHistory()
      .then((history) => {
        // Take only last 3 for preview
        setMatches(history.slice(0, 3));
      })
      .catch((error) => {
        console.warn('Failed to fetch history:', error);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Card title="Recent operations" description="Loading...">
        <div className="py-4 text-center text-slate-400">Loading matches...</div>
      </Card>
    );
  }

  if (matches.length === 0) {
    return (
      <Card title="Recent operations" description="Your last few matches.">
        <div className="py-4 text-center text-slate-400">No matches played yet.</div>
      </Card>
    );
  }

  return (
    <Card title="Recent operations" description="Your last few matches.">
      <ul className="space-y-3">
        {matches.map((match) => (
          <li
            key={match.id}
            className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3 text-sm"
          >
            <div>
              <p className="font-semibold text-white">{match.opponentName}</p>
              <p className="text-xs text-slate-400">
                {match.result === 'win' ? 'Victory' : 'Defeat'} ·{' '}
                {match.accuracy}% accuracy ·{' '}
                {new Date(match.date).toLocaleString()}
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${match.result === 'win'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-red-500/20 text-red-300'
                }`}
            >
              {match.result.toUpperCase()}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
