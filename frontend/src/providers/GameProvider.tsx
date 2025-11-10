import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';

import { api } from '@/lib/api';
import type { MatchState } from '@/types/match';

type GameStatus = 'idle' | 'connecting' | 'ready' | 'error';

interface GameContextValue {
  match: MatchState | null;
  status: GameStatus;
  connectToMatch: (matchId: string) => Promise<void>;
  disconnect: () => void;
  sendChat: (message: string) => Promise<void>;
  fireAt: (coordinates: { x: number; y: number }) => Promise<void>;
  placeFleet: (
    payload: Parameters<typeof api.match.placeFleet>[1],
  ) => Promise<void>;
}

const GameContext = createContext<GameContextValue | undefined>(undefined);

export function GameProvider({ children }: PropsWithChildren) {
  const [match, setMatch] = useState<MatchState | null>(null);
  const [status, setStatus] = useState<GameStatus>('idle');
  const subscriptionRef = useRef<(() => void) | null>(null);

  const disconnect = useCallback(() => {
    subscriptionRef.current?.();
    subscriptionRef.current = null;
    setMatch(null);
    setStatus('idle');
  }, []);

  const connectToMatch = useCallback(async (matchId: string) => {
    setStatus('connecting');
    try {
      const state = await api.match.fetchState(matchId);
      setMatch(state);
      subscriptionRef.current = api.match.subscribe(matchId, setMatch);
      setStatus('ready');
    } catch (error) {
      setStatus('error');
      console.error('connectToMatch not wired yet', error);
      throw error;
    }
  }, []);

  useEffect(() => disconnect, [disconnect]);

  const sendChat = useCallback(
    async (message: string) => {
      if (!match) return;
      await api.match.sendChat({ matchId: match.id, message });
    },
    [match],
  );

  const fireAt = useCallback(
    async (coordinates: { x: number; y: number }) => {
      if (!match) return;
      const updated = await api.match.fire({
        matchId: match.id,
        coordinates,
      });
      setMatch(updated);
    },
    [match],
  );

  const placeFleet = useCallback<GameContextValue['placeFleet']>(
    async (payload) => {
      if (!match) return;
      await api.match.placeFleet(match.id, payload);
    },
    [match],
  );

  const value = useMemo(
    () => ({
      match,
      status,
      connectToMatch,
      disconnect,
      sendChat,
      fireAt,
      placeFleet,
    }),
    [connectToMatch, disconnect, fireAt, match, placeFleet, sendChat, status],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used inside GameProvider');
  }
  return context;
}
