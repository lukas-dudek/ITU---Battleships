import { Outlet } from 'react-router-dom';

export function PublicLayout() {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6 rounded-3xl border border-white/10 bg-white/5 p-8 text-white backdrop-blur">
      <Outlet />
    </div>
  );
}
