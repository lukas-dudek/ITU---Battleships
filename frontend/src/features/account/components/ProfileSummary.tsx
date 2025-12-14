/**
 * @file ProfileSummary.tsx
 * @author Lukáš Dudek (xdudekl00)
 * 
 * Component displaying user profile summary.
 */
import type { User } from '@/types/user';

import { Card } from '@/components/ui/Card';

interface ProfileSummaryProps {
  user: User;
}

export function ProfileSummary({ user }: ProfileSummaryProps) {
  return (
    <Card title="Commander profile" description="Identity & ranking overview">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <p className="text-sm text-slate-400">Nickname</p>
          <p className="text-lg font-semibold text-white">{user.nickname}</p>
        </div>
        <div>
          <p className="text-sm text-slate-400">Email</p>
          <p className="text-lg font-semibold text-white">{user.email}</p>
        </div>
        <div>
          <p className="text-sm text-slate-400">ELO rating</p>
          <p className="text-3xl font-bold text-brand-mint">{user.elo}</p>
        </div>
        <div>
          <p className="text-sm text-slate-400">Enlisted</p>
          <p className="text-lg font-semibold text-white">
            {new Date(user.createdAt).toLocaleDateString()}
          </p>
        </div>
      </div>
    </Card>
  );
}
