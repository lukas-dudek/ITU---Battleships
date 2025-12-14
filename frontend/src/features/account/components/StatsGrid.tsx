/**
 * @file StatsGrid.tsx
 * @author Lukáš Dudek (xdudekl00)
 * 
 * Grid layout for user statistics.
 */
import type { UserStatsSnapshot } from '@/types/user';

import { Card } from '@/components/ui/Card';

interface StatsGridProps {
  stats?: UserStatsSnapshot;
}

const statConfig: Array<{
  key: keyof UserStatsSnapshot;
  label: string;
  suffix?: string;
}> = [
    { key: 'gamesPlayed', label: 'Games Played' },
    { key: 'gamesWon', label: 'Games Won' },
    { key: 'winRate', label: 'Win Rate', suffix: '%' },
    { key: 'accuracy', label: 'Accuracy', suffix: '%' },
    { key: 'avgTurnsToWin', label: 'Avg. Turns to Win' },
    { key: 'shipsSunkPerGame', label: 'Ships Sunk / Game' },
    { key: 'bestStreak', label: 'Best Streak' },
    { key: 'currentStreak', label: 'Current Streak' },
  ];

export function StatsGrid({ stats }: StatsGridProps) {
  return (
    <Card
      title="Performance overview"
      description="Live stats synced from backend once wired"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statConfig.map((stat) => (
          <div
            key={stat.key}
            className="rounded-xl border border-white/10 bg-slate-900/70 p-4"
          >
            <p className="text-xs uppercase tracking-wide text-slate-500">
              {stat.label}
            </p>
            <p className="mt-2 text-2xl font-semibold text-white">
              {stats
                ? `${stats[stat.key]}${stat.suffix ?? ''}`
                : '—'}
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}
