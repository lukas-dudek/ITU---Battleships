import { Link } from 'react-router-dom';

import { EmptyState } from '@/components/feedback/EmptyState';
import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="py-24">
      <EmptyState
        title="Page not found"
        description="The fleet could not locate this route. Check the URL or return to the main menu."
      >
        <Link to="/">
          <Button variant="secondary">Return to main menu</Button>
        </Link>
      </EmptyState>
    </div>
  );
}
