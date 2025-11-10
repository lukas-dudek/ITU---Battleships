import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { useAuth } from '@/providers/AuthProvider';

export function ProtectedLayout() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated && !import.meta.env.DEV) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
