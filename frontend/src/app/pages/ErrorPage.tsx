import { useRouteError } from 'react-router-dom';

import { EmptyState } from '@/components/feedback/EmptyState';
import { Button } from '@/components/ui/Button';

export function ErrorPage() {
  const error = useRouteError() as Error & { statusText?: string };

  return (
    <div className="py-24">
      <EmptyState
        title="Something went wrong"
        description={error?.message ?? error?.statusText ?? 'Unknown error'}
      >
        <div className="flex gap-4">
          <Button variant="secondary" onClick={() => window.location.href = '/'}>
            Go to Menu
          </Button>
          <Button onClick={() => window.location.reload()}>
            Try Again
          </Button>
        </div>
      </EmptyState>
    </div>
  );
}
