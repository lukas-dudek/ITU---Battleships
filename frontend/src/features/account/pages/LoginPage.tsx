/**
 * @file LoginPage.tsx
 * @author Lukáš Dudek (xdudekl00)
 * 
 * User login page.
 */
import { Link } from 'react-router-dom';

import { AuthForm } from '@/features/account/components/AuthForm';

export function LoginPage() {
  return (
    <div className="space-y-6 text-white">
      <div>
        <p className="text-sm uppercase tracking-[0.4em] text-brand-mint">
          Welcome back
        </p>
        <h2 className="text-3xl font-bold">Sign in to command your fleet</h2>
        <p className="text-sm text-slate-300">
          Access quick play, stats, and your current deployments.
        </p>
      </div>
      <AuthForm mode="login" />
      <p className="text-center text-sm text-slate-400">
        Need an account?{' '}
        <Link className="text-brand-mint" to="/register">
          Register here
        </Link>
      </p>
    </div>
  );
}
