import { createBrowserRouter } from 'react-router-dom';

import RootLayout from '@/app/layouts/RootLayout';
import { PublicLayout } from '@/app/layouts/PublicLayout';
import { ProtectedLayout } from '@/app/layouts/ProtectedLayout';
import { ErrorPage } from '@/app/pages/ErrorPage';
import { NotFoundPage } from '@/app/pages/NotFoundPage';

import { LoginPage } from '@/features/account/pages/LoginPage';
import { RegisterPage } from '@/features/account/pages/RegisterPage';
import { ProfileOverviewPage } from '@/features/account/pages/ProfileOverviewPage';
import { StatsHistoryPage } from '@/features/account/pages/StatsHistoryPage';

import { MainMenuPage } from '@/features/lobby/pages/MainMenuPage';
import { LeaderboardPage } from '@/features/lobby/pages/LeaderboardPage';
import { HistoryPage } from '@/features/lobby/pages/HistoryPage';
import { HowToPlayPage } from '@/features/lobby/pages/HowToPlayPage';

import { GameRoomPage } from '@/features/gameplay/pages/GameRoomPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <ErrorPage />,
    children: [
      {
        element: <ProtectedLayout />,
        children: [
          { index: true, element: <MainMenuPage /> },
          { path: 'leaderboard', element: <LeaderboardPage /> },
          { path: 'history', element: <HistoryPage /> },
          { path: 'profile', element: <ProfileOverviewPage /> },
          { path: 'profile/history', element: <StatsHistoryPage /> },
          { path: 'game/:matchId', element: <GameRoomPage /> },
        ],
      },
      {
        element: <PublicLayout />,
        children: [
          { path: 'login', element: <LoginPage /> },
          { path: 'register', element: <RegisterPage /> },
        ],
      },
      { path: 'how-to-play', element: <HowToPlayPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
