import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { useAuth } from '@/providers/AuthProvider';

export function ProtectedLayout() {
  const { isAuthenticated, status, guestLogin } = useAuth();
  const location = useLocation();

  useEffect(() => {
    // If we're not authenticated and initialization is done (idle),
    // and we're not currently trying to login (loading),
    // trigger auto guest login.
    if (!isAuthenticated && status === 'idle') {
      guestLogin();
    }
  }, [isAuthenticated, status, guestLogin]);

  // Show nothing or a loader while authenticating (initial load or guest login in progress)
  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="mb-4 text-4xl animate-bounce">👾</div>
          <p className="text-slate-400">Connecting to command center...</p>
        </div>
      </div>
    );
  }

  // If authentication failed (guest login error), redirect to login page
  if (!isAuthenticated && status === 'error') {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  // If authenticated, render the content
  if (isAuthenticated) {
    return <Outlet />;
  }

  return null;
}
