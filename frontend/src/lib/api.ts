import type { ApiShape } from '@/lib/apiTypes';

const notImplemented = (action: string) => {
  return async (...args: unknown[]) => {
    console.warn(`${action} called with`, args);
    throw new Error(`${action} is not implemented yet.`);
  };
};

export const api: ApiShape = {
  auth: {
    login: notImplemented('auth.login'),
    register: notImplemented('auth.register'),
    fetchProfile: notImplemented('auth.fetchProfile'),
    updateProfile: notImplemented('auth.updateProfile'),
  },
  stats: {
    fetchSnapshot: notImplemented('stats.fetchSnapshot'),
    fetchHistory: notImplemented('stats.fetchHistory'),
  },
  lobby: {
    quickPlay: notImplemented('lobby.quickPlay'),
    createGame: notImplemented('lobby.createGame'),
    fetchTemplates: notImplemented('lobby.fetchTemplates'),
    leaderboard: notImplemented('lobby.leaderboard'),
  },
  match: {
    fetchState: notImplemented('match.fetchState'),
    placeFleet: notImplemented('match.placeFleet'),
    fire: notImplemented('match.fire'),
    sendChat: notImplemented('match.sendChat'),
    subscribe: (matchId: string) => {
      console.warn('match.subscribe is not wired yet', matchId);
      return () => {
        console.warn('Unsubscribed from match', matchId);
      };
    },
  },
};
