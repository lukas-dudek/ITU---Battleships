import { Outlet } from 'react-router-dom';

import { AppNav } from '@/components/navigation/AppNav';

export function RootLayout() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white">
      <AppNav />
      <main className="mx-auto w-full max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}

export default RootLayout;
