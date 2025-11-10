import { NavLink } from 'react-router-dom';

import { useAuth } from '@/providers/AuthProvider';
import { cn } from '@/lib/utils/cn';

const links = [
  { to: '/', label: 'Main Menu' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/history', label: 'Game History' },
  { to: '/how-to-play', label: 'How to Play' },
];

export function AppNav() {
  const { isAuthenticated, user, logout } = useAuth();

  return (
    <header className="border-b border-white/5 bg-slate-950/60 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-brand-mint">
            Battleship
          </p>
          <h1 className="text-xl font-bold text-white">Fleet Command Center</h1>
        </div>
        <nav className="flex flex-1 items-center justify-center gap-2">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                cn(
                  'rounded-full px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:text-white',
                  isActive && 'bg-white/10 text-white',
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <div className="text-right">
                <p className="text-xs uppercase tracking-wide text-slate-400">
                  Logged in as
                </p>
                <p className="text-sm font-semibold text-white">
                  {user?.nickname ?? 'Commander'}
                </p>
              </div>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg border border-white/20 px-3 py-1.5 text-sm font-semibold text-white hover:border-brand-mint hover:text-brand-mint"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className="rounded-lg border border-white/20 px-3 py-1.5 text-sm font-semibold text-white hover:border-brand-mint hover:text-brand-mint"
              >
                Login
              </NavLink>
              <NavLink
                to="/register"
                className="rounded-lg bg-brand-mint px-3 py-1.5 text-sm font-semibold text-slate-900 hover:bg-emerald-300"
              >
                Register
              </NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
