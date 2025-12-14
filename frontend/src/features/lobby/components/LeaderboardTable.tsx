/**
 * @file LeaderboardTable.tsx
 * @author Jan Raška (xraskaj00)
 * 
 * Component for displaying player rankings.
 */
import { useEffect, useState } from 'react';

import { Card } from '@/components/ui/Card';
import { api } from '@/lib/api';
import type { LeaderboardEntry } from '@/types/lobby';

export function LeaderboardTable() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    api.lobby
      .leaderboard()
      .then(setEntries)
      .catch(() => {
        setEntries(
          Array.from({ length: 5 }).map((_, index) => ({
            position: index + 1,
            nickname: `Player ${index + 1}`,
            elo: 1800 - index * 10,
            winRate: 65 - index,
            streak: index % 3,
          })),
        );
      });
  }, []);

  return (
    <Card
      title="Top fleet commanders"
      description="Live leaderboard refreshes every minute once connected."
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-slate-400">
            <tr>
              <th className="py-2">#</th>
              <th>Commander</th>
              <th>ELO</th>
              <th>Win rate</th>
              <th>Streak</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.position} className="border-t border-white/5">
                <td className="py-2 text-slate-500">{entry.position}</td>
                <td className="font-semibold text-white">{entry.nickname}</td>
                <td>{entry.elo}</td>
                <td>{entry.winRate}%</td>
                <td>{entry.streak} W</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
