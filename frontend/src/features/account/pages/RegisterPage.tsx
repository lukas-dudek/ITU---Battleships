/**
 * @file RegisterPage.tsx
 * @author Lukáš Dudek (xdudekl00)
 * 
 * User registration page.
 */
import { Link } from 'react-router-dom';

import { AuthForm } from '@/features/account/components/AuthForm';

export function RegisterPage() {
  return (
    <div className="space-y-6 text-white">
      <div>
        <p className="text-sm uppercase tracking-[0.4em] text-brand-mint">
          Join the fleet
        </p>
        <h2 className="text-3xl font-bold">Create your Battleship identity</h2>
        <p className="text-sm text-slate-300">
          Register now to persist stats, track history, and climb the leaderboard.
        </p>
      </div>
      <AuthForm mode="register" />
      <p className="text-center text-sm text-slate-400">
        Already enlisted?{' '}
        <Link className="text-brand-mint" to="/login">
          Login
        </Link>
      </p>
    </div>
  );
}
