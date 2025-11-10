import { Card } from '@/components/ui/Card';
import type { GameHistoryEntry } from '@/types/user';

const placeholders: GameHistoryEntry[] = Array.from({ length: 3 }).map(
  (_, index) => ({
    id: `placeholder-${index}`,
    opponent: `Opponent ${index + 1}`,
    result: index % 2 === 0 ? 'win' : 'loss',
    playedAt: new Date().toISOString(),
    durationSeconds: 600 + index * 45,
    shotsFired: 30 + index * 5,
    accuracy: 65 - index * 3,
    variant: index === 0 ? 'standard' : 'short',
  }),
);

export function HistoryPreview() {
  return (
    <Card
      title="Recent operations"
      description="Syncs with stats service to show the last few matches."
    >
      <ul className="space-y-3">
        {placeholders.map((match) => (
          <li
            key={match.id}
            className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3 text-sm"
          >
            <div>
              <p className="font-semibold text-white">{match.opponent}</p>
              <p className="text-xs text-slate-400">
                {match.result === 'win' ? 'Victory' : 'Defeat'} ·{' '}
                {match.variant} ·{' '}
                {new Date(match.playedAt).toLocaleString()}
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                match.result === 'win'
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
