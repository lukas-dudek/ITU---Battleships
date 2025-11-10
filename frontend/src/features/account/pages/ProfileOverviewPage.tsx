import { useAuth } from '@/providers/AuthProvider';
import { Card } from '@/components/ui/Card';
import { ProfileSummary } from '@/features/account/components/ProfileSummary';
import { StatsGrid } from '@/features/account/components/StatsGrid';
import { EmptyState } from '@/components/feedback/EmptyState';

export function ProfileOverviewPage() {
  const { user } = useAuth();

  if (!user) {
    return (
      <EmptyState
        title="No profile available"
        description="Authenticate to load your stats, match history, and customization options."
      />
    );
  }

  return (
    <div className="space-y-6">
      <ProfileSummary user={user} />
      <StatsGrid />
      <Card
        title="Personalization roadmap"
        description="Avatar uploads, social links, and privacy settings live here."
      >
        <p className="text-sm text-slate-300">
          This placeholder reserves space for upcoming profile configuration UI.
          Connect the API module once backend endpoints are published.
        </p>
      </Card>
    </div>
  );
}
