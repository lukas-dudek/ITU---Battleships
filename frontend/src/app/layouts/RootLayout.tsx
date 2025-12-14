import { Outlet, useLocation } from 'react-router-dom';

import { AppNav } from '@/components/navigation/AppNav';

export function RootLayout() {
  const location = useLocation();
  const isGameRoom = location.pathname.startsWith('/game/');

  return (
    <div className={`min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white ${isGameRoom ? 'flex flex-col h-screen overflow-hidden' : ''}`}>
      <AppNav />
      {/* 
        For game room, we want full width/height without constraints.
        For other pages, keep the centered container.
      */}
      <main className={isGameRoom ? 'w-full flex-1 min-h-0' : 'mx-auto w-full max-w-6xl px-4 py-8'}>
        <Outlet />
      </main>
    </div>
  );
}

export default RootLayout;
