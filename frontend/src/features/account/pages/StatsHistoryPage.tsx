import { EmptyState } from '@/components/feedback/EmptyState';
import { Card } from '@/components/ui/Card';

export function StatsHistoryPage() {
  return (
    <div className="space-y-6">
      <Card
        title="Match history filters"
        description="Once connected, this block hosts variant/date/opponent filters."
      >
        <div className="grid gap-4 md:grid-cols-3">
          {['Variant', 'Opponent', 'Date range'].map((label) => (
            <div
              key={label}
              className="rounded-xl border border-white/10 bg-slate-900/60 p-4 text-sm text-slate-400"
            >
              {label} filter placeholder
            </div>
          ))}
        </div>
      </Card>
      <EmptyState
        title="Match timeline coming soon"
        description="Wire the stats API to render a paginated list with replay links."
      />
    </div>
  );
}
