/**
 * @file GameCreationPanel.tsx
 * @author Jan Raška (xraskaj00)
 * 
 * Component for creating custom game lobbies.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';
import type { CreateGamePayload } from '@/lib/apiTypes';
import type { GameTemplate } from '@/types/lobby';

export function GameCreationPanel() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<GameTemplate[]>([]);
  const [selection, setSelection] = useState<CreateGamePayload>({
    templateId: '',
    inviteOnly: false,
  });
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.lobby
      .fetchTemplates()
      .then(setTemplates)
      .catch(() => {
        setTemplates([
          {
            id: 'standard',
            name: 'Standard 10×10',
            boardSize: 10,
            timePerTurnSeconds: 30,
            description: 'Classic battleship rules, 30 seconds per turn.',
          },
          {
            id: 'quick',
            name: 'Quick 8×8',
            boardSize: 8,
            timePerTurnSeconds: 15,
            description: 'Smaller board, faster turns for quick games.',
          },
        ]);
      });
  }, []);

  const handleSubmit = async () => {
    setIsCreating(true);
    setError(null);

    try {
      const payload = {
        ...selection,
        templateId: selection.templateId || (templates[0]?.id ?? 'standard'),
      };

      const matchState = await api.lobby.createGame(payload);
      console.log('🎮 Game created:', matchState);

      // Navigate to the game room
      navigate(`/game/${matchState.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create game');
      setIsCreating(false);
    }
  };

  return (
    <Card
      title="Create custom game"
      description="Select a template, toggle privacy, and invite friends."
      actions={
        <Button onClick={handleSubmit} disabled={isCreating}>
          {isCreating ? 'Creating...' : 'Create lobby'}
        </Button>
      }
    >
      <div className="flex flex-wrap gap-3">
        {templates.map((template) => (
          <button
            key={template.id}
            type="button"
            onClick={() =>
              setSelection((prev) => ({ ...prev, templateId: template.id }))
            }
            className={`rounded-2xl border-2 px-4 py-3 text-left text-sm transition-all duration-200 ${selection.templateId === template.id
              ? 'border-brand-mint bg-brand-mint/10 text-white shadow-[0_0_15px_rgba(110,231,183,0.2)]'
              : 'border-white/20 bg-white/5 text-slate-200 hover:border-white/50'
              }`}
          >
            <p className="font-semibold">{template.name}</p>
            <p className="text-xs text-slate-400">{template.description}</p>
          </button>
        ))}
        {!templates.length && (
          <p className="text-sm text-slate-400">
            Loading templates...
          </p>
        )}
      </div>
      <div className="mt-4 space-y-3">
        <label className="flex items-center gap-2 text-sm text-slate-300">
          <input
            type="checkbox"
            checked={selection.inviteOnly}
            onChange={(event) =>
              setSelection((prev) => ({
                ...prev,
                inviteOnly: event.target.checked,
              }))
            }
            className="rounded border-white/30"
          />
          Invite only lobby
        </label>
        {selection.inviteOnly && (
          <input
            className="w-full rounded-lg border-2 border-white/20 bg-slate-900/80 px-4 py-2 text-white focus:border-brand-mint focus:outline-none transition-colors"
            placeholder="Optional lobby password"
            value={selection.password ?? ''}
            onChange={(event) =>
              setSelection((prev) => ({ ...prev, password: event.target.value }))
            }
          />
        )}
      </div>
      {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
    </Card>
  );
}
