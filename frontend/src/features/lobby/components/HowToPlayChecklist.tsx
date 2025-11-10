import { Card } from '@/components/ui/Card';

const steps = [
  {
    title: 'Deploy your fleet',
    detail:
      'Place ships manually or accept auto-placement. Fleet parity is enforced.',
  },
  {
    title: 'Engage the enemy',
    detail:
      'Turns are timed. Select a coordinate on the opponent grid to fire.',
  },
  {
    title: 'Track intel',
    detail:
      'Right-side panel highlights shot outcomes, streaks, and last impact.',
  },
  {
    title: 'Communicate & react',
    detail:
      'In-match chat and quick emojis maintain sportsmanship. Rage quits incur penalties.',
  },
];

export function HowToPlayChecklist() {
  return (
    <Card
      title="How to play Battleship Online"
      description="High-level UX flow each feature owner can expand."
    >
      <ol className="space-y-4">
        {steps.map((step, index) => (
          <li
            key={step.title}
            className="flex gap-4 rounded-2xl border border-white/10 bg-white/5 p-4"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-mint/20 text-lg font-bold text-brand-mint">
              {index + 1}
            </span>
            <div>
              <h3 className="text-lg font-semibold text-white">{step.title}</h3>
              <p className="text-sm text-slate-300">{step.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
