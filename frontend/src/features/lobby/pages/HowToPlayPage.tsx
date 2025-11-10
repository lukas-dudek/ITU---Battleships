import { HowToPlayChecklist } from '@/features/lobby/components/HowToPlayChecklist';

export function HowToPlayPage() {
  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm uppercase tracking-[0.4em] text-brand-mint">
          Rules & tips
        </p>
        <h2 className="text-3xl font-bold text-white">How to play</h2>
        <p className="max-w-2xl text-sm text-slate-300">
          Expand each checklist item with tutorials, animations, or video
          snippets later. This page belongs to the main-menu owner.
        </p>
      </header>
      <HowToPlayChecklist />
    </div>
  );
}
