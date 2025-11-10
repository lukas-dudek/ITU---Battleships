import { useState } from 'react';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';
import type { QuickPlayRequest } from '@/types/lobby';

const variants: QuickPlayRequest['variant'][] = ['standard', 'short', 'supershort'];

export function QuickPlayPanel() {
  const [request, setRequest] = useState<QuickPlayRequest>({
    variant: 'standard',
    ranked: true,
    allowGuests: true,
  });
  const [status, setStatus] = useState<'idle' | 'pending' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);

  const handleQuickPlay = async () => {
    setStatus('pending');
    setError(null);
    try {
      await api.lobby.quickPlay(request);
      setStatus('done');
    } catch (err) {
      setStatus('idle');
      setError(
        err instanceof Error
          ? err.message
          : 'Quick play is waiting for backend integration.',
      );
    }
  };

  return (
    <Card
      title="Quick play"
      description="Match with a random opponent within 30 seconds."
      actions={
        <Button onClick={handleQuickPlay} disabled={status === 'pending'}>
          {status === 'pending' ? 'Searching…' : 'Find opponent'}
        </Button>
      }
    >
      <div className="flex flex-wrap gap-3">
        {variants.map((variant) => (
          <button
            key={variant}
            type="button"
            onClick={() => setRequest((prev) => ({ ...prev, variant }))}
            className={`rounded-full px-4 py-1 text-sm capitalize ${
              request.variant === variant
                ? 'bg-brand-mint text-slate-900'
                : 'bg-white/5 text-white hover:bg-white/10'
            }`}
          >
            {variant}
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-300">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={request.ranked}
            onChange={(event) =>
              setRequest((prev) => ({ ...prev, ranked: event.target.checked }))
            }
          />
          Ranked matchmaking
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={request.allowGuests}
            onChange={(event) =>
              setRequest((prev) => ({
                ...prev,
                allowGuests: event.target.checked,
              }))
            }
          />
          Allow guest players
        </label>
      </div>
      {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
    </Card>
  );
}
