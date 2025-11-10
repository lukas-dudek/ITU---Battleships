import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/feedback/EmptyState';

export function HistoryPage() {
  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm uppercase tracking-[0.4em] text-brand-mint">
          Mission logs
        </p>
        <h2 className="text-3xl font-bold text-white">Game history</h2>
        <p className="max-w-2xl text-sm text-slate-300">
          Filters mirror the research findings: variant, opponent, and timeframe,
          plus quick replay access.
        </p>
      </header>
      <Card title="Filters">
        <div className="grid gap-4 md:grid-cols-3">
          {['Variant', 'Opponent', 'Date range'].map((filter) => (
            <div
              key={filter}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-5 text-sm text-slate-400"
            >
              {filter} selector placeholder
            </div>
          ))}
        </div>
      </Card>
      <EmptyState
        title="History feed pending API"
        description="Bind to stats.fetchHistory via TanStack Query or SWR when backend is delivered."
      />
    </div>
  );
}
