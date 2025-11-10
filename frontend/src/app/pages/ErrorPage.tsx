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
        <Button onClick={() => window.location.reload()}>Reload</Button>
      </EmptyState>
    </div>
  );
}
