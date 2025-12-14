/**
 * @file ProfileOverviewPage.tsx
 * @author Lukáš Dudek (xdudekl00)
 * 
 * Dashboard page showing user profile and high-level stats.
 */
import { useEffect, useState } from 'react';
import { useAuth } from '@/providers/AuthProvider';
import { Card } from '@/components/ui/Card';
import { ProfileSummary } from '@/features/account/components/ProfileSummary';
import { StatsGrid } from '@/features/account/components/StatsGrid';
import { EmptyState } from '@/components/feedback/EmptyState';
import { api } from '@/lib/api';
import type { UserStatsSnapshot } from '@/types/user';

export function ProfileOverviewPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<UserStatsSnapshot | undefined>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadStats();
    }
  }, [user]);

  const loadStats = async () => {
    try {
      const userStats = await api.stats.fetchSnapshot();
      setStats(userStats);
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
    }
  };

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

      {loading ? (
        <Card title="Loading statistics..." description="Please wait">
          <div className="animate-pulse h-32 bg-slate-800 rounded" />
        </Card>
      ) : (
        <StatsGrid stats={stats} />
      )}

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
