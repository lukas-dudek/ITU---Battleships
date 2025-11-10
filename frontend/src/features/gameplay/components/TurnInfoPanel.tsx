import { Card } from '@/components/ui/Card';

import type { MatchState } from '@/types/match';

interface TurnInfoPanelProps {
  match?: MatchState | null;
}

export function TurnInfoPanel({ match }: TurnInfoPanelProps) {
  return (
    <Card title="Mission status" description="Synced via WebSocket once ready.">
      <dl className="grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs uppercase tracking-wide text-slate-500">
            Phase
          </dt>
          <dd className="text-xl font-semibold text-white">
            {match?.status ?? 'Awaiting deployment'}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-slate-500">
            Current turn
          </dt>
          <dd className="text-xl font-semibold text-white">
            {match?.currentTurn ?? '—'}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-slate-500">
            Timer
          </dt>
          <dd className="text-xl font-semibold text-brand-mint">
            {match?.timerSeconds ?? 30}s
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-slate-500">
            Board size
          </dt>
          <dd className="text-xl font-semibold text-white">
            {match?.boardSize ?? 10}×{match?.boardSize ?? 10}
          </dd>
        </div>
      </dl>
    </Card>
  );
}
