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

import { api, socketClient } from '@/lib/api';
import { useAuth } from '@/providers/AuthProvider';
import type { MatchState, ChatMessage } from '@/types/match';

type GameStatus = 'idle' | 'connecting' | 'ready' | 'error' | 'finished';

interface ShotResult {
  hit: boolean;
  sunk: boolean;
  shipId?: string;
  gameOver: boolean;
  winnerId?: string;
}

interface GameContextValue {
  match: MatchState | null;
  status: GameStatus;
  chatMessages: ChatMessage[];
  lastShotResult: ShotResult | null;
  gameOverData: { winnerId: string } | null;
  connectToMatch: (matchId: string) => Promise<void>;
  disconnect: () => void;
  sendChat: (message: string) => Promise<void>;
  fireAt: (coordinates: { x: number; y: number }) => Promise<void>;
  placeFleet: (
    payload: Parameters<typeof api.match.placeFleet>[1],
  ) => Promise<void>;
  isMyTurn: boolean;
  isDeploymentPhase: boolean;
}

const GameContext = createContext<GameContextValue | undefined>(undefined);

export function GameProvider({ children }: PropsWithChildren) {
  const [match, setMatch] = useState<MatchState | null>(null);
  const [status, setStatus] = useState<GameStatus>('idle');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [lastShotResult, setLastShotResult] = useState<ShotResult | null>(null);
  const [gameOverData, setGameOverData] = useState<{ winnerId: string } | null>(null);
  const subscriptionRef = useRef<(() => void) | null>(null);

  // Get auth state to know when socket is ready
  const { isAuthenticated } = useAuth();

  // Setup WebSocket event listeners
  useEffect(() => {
    if (!isAuthenticated) return;

    const socket = socketClient.getSocket();
    if (!socket) return;

    const handleChatMessage = (message: ChatMessage) => {
      setChatMessages((prev) => [...prev, message]);
    };

    const handleShotResult = (result: ShotResult) => {
      console.log('🎯 Shot result received:', result);
      setLastShotResult(result);
      if (result.gameOver && result.winnerId) {
        console.log('🏆 Game over from shot result, winner:', result.winnerId);
        setGameOverData({ winnerId: result.winnerId });
        setStatus('finished');
      }
    };

    const handleGameOver = (data: { winnerId: string }) => {
      console.log('🏆 Game over event received:', data);
      setGameOverData(data);
      setStatus('finished');
    };

    /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
    const handleFleetPlaced = (data: { success: boolean; error?: string }) => {
      console.log('🚢 Fleet placement result:', data);
      if (!data.success) {
        alert(`Failed to deploy fleet: ${data.error}`); // Simple alert for now
      }
    };

    // Attach listeners
    socketClient.onChatMessage(handleChatMessage);
    socketClient.onShotResult(handleShotResult);
    socketClient.onGameOver(handleGameOver);
    socketClient.onFleetPlaced(handleFleetPlaced);

    console.log('✅ Game event listeners attached');

    return () => {
      const socket = socketClient.getSocket();
      socket?.off('chat-message', handleChatMessage);
      socket?.off('shot-result', handleShotResult);
      socket?.off('game-over', handleGameOver);
      socket?.off('fleet-placed', handleFleetPlaced);
    };
  }, [isAuthenticated]);

  const disconnect = useCallback(() => {
    subscriptionRef.current?.();
    subscriptionRef.current = null;
    setMatch(null);
    setStatus('idle');
    setChatMessages([]);
    setLastShotResult(null);
    setGameOverData(null);
  }, []);

  const connectToMatch = useCallback(async (matchId: string) => {
    setStatus('connecting');
    setChatMessages([]);
    setLastShotResult(null);
    setGameOverData(null);
    try {
      const state = await api.match.fetchState(matchId);
      setMatch(state);

      // If game is already finished, restore game over state
      if (state.status === 'finished' && state.winnerId) {
        console.log('🏆 Game already finished, restoring winner:', state.winnerId);
        setGameOverData({ winnerId: state.winnerId });
        setStatus('finished');
      } else {
        setStatus('ready');
      }

      subscriptionRef.current = api.match.subscribe(matchId, (updatedState) => {
        setMatch(updatedState);

        // Also check for completion via state update (fallback if event missed)
        if (updatedState.status === 'finished' && updatedState.winnerId) {
          setGameOverData({ winnerId: updatedState.winnerId });
          setStatus('finished');
        }
      });
    } catch (error) {
      setStatus('error');
      console.error('Failed to connect to match:', error);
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
      if (!match || match.currentTurn !== 'self' || match.status !== 'in-progress') return;
      setLastShotResult(null);
      await api.match.fire({
        matchId: match.id,
        coordinates,
      });
      // State will be updated via WebSocket match-update event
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

  const isMyTurn = match?.currentTurn === 'self';
  const isDeploymentPhase = match?.status === 'deploying';

  const value = useMemo(
    () => ({
      match,
      status,
      chatMessages,
      lastShotResult,
      gameOverData,
      connectToMatch,
      disconnect,
      sendChat,
      fireAt,
      placeFleet,
      isMyTurn,
      isDeploymentPhase,
    }),
    [connectToMatch, disconnect, fireAt, match, placeFleet, sendChat, status, chatMessages, lastShotResult, gameOverData, isMyTurn, isDeploymentPhase],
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

