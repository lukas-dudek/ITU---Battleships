import { useEffect, useState } from 'react';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';
import type { CreateGamePayload } from '@/lib/apiTypes';
import type { GameTemplate } from '@/types/lobby';

export function GameCreationPanel() {
  const [templates, setTemplates] = useState<GameTemplate[]>([]);
  const [selection, setSelection] = useState<CreateGamePayload>({
    templateId: '',
    inviteOnly: false,
  });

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
            description: 'Classic ruleset placeholder until backend is ready.',
          },
        ]);
      });
  }, []);

  const handleSubmit = () => {
    if (!selection.templateId && templates.length) {
      setSelection((prev) => ({ ...prev, templateId: templates[0].id }));
    }
    api.lobby
      .createGame(selection)
      .catch((error) =>
        console.warn('createGame pending backend integration', error),
      );
  };

  return (
    <Card
      title="Create custom game"
      description="Select a template, toggle privacy, and generate invite links."
      actions={<Button onClick={handleSubmit}>Create lobby</Button>}
    >
      <div className="flex flex-wrap gap-3">
        {templates.map((template) => (
          <button
            key={template.id}
            type="button"
            onClick={() =>
              setSelection((prev) => ({ ...prev, templateId: template.id }))
            }
            className={`rounded-2xl border px-4 py-3 text-left text-sm ${
              selection.templateId === template.id
                ? 'border-brand-mint bg-brand-mint/10 text-white'
                : 'border-white/10 bg-white/5 text-slate-200 hover:border-brand-mint/60'
            }`}
          >
            <p className="font-semibold">{template.name}</p>
            <p className="text-xs text-slate-400">{template.description}</p>
          </button>
        ))}
        {!templates.length && (
          <p className="text-sm text-slate-400">
            Templates will load once backend endpoints are available.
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
          />
          Invite only lobby
        </label>
        {selection.inviteOnly && (
          <input
            className="w-full rounded-lg border border-white/10 bg-slate-900/80 px-4 py-2 text-white focus:border-brand-mint focus:outline-none"
            placeholder="Optional lobby password"
            value={selection.password ?? ''}
            onChange={(event) =>
              setSelection((prev) => ({ ...prev, password: event.target.value }))
            }
          />
        )}
      </div>
    </Card>
  );
}
