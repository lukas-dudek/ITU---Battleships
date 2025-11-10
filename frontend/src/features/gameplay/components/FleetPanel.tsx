import type { FleetPlacement } from '@/types/match';

import { Card } from '@/components/ui/Card';

interface FleetPanelProps {
  fleet?: FleetPlacement[];
  onAutoPlace?: () => void;
}

export function FleetPanel({ fleet = [], onAutoPlace }: FleetPanelProps) {
  return (
    <Card
      title="Fleet status"
      description="Manual or auto placement hooks in here."
      actions={
        <button
          type="button"
          onClick={onAutoPlace}
          className="text-sm font-semibold text-brand-mint"
        >
          Auto arrange
        </button>
      }
    >
      {fleet.length === 0 ? (
        <p className="text-sm text-slate-400">
          Fleet data will arrive from the game module once connected.
        </p>
      ) : (
        <ul className="space-y-3">
          {fleet.map((ship) => (
            <li
              key={ship.id}
              className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200"
            >
              <span>{ship.id}</span>
              <span className="text-xs uppercase tracking-wide text-slate-400">
                {ship.size} tiles · {ship.orientation}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
