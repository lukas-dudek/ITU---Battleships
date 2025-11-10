import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import type { User } from '@/types/user';
import type { LoginPayload, RegisterPayload } from '@/lib/apiTypes';
import { api } from '@/lib/api';

type AuthStatus = 'idle' | 'loading' | 'ready' | 'error';

interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>('idle');

  const login = useCallback(async (payload: LoginPayload) => {
    setStatus('loading');
    try {
      const nextUser = await api.auth.login(payload);
      setUser(nextUser);
      setStatus('ready');
    } catch (error) {
      setStatus('error');
      console.error('Login not implemented yet', payload, error);
      throw error;
    }
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    setStatus('loading');
    try {
      const nextUser = await api.auth.register(payload);
      setUser(nextUser);
      setStatus('ready');
    } catch (error) {
      setStatus('error');
      console.error('Register not implemented yet', payload, error);
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    setUser(null);
    setStatus('idle');
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      const nextUser = await api.auth.fetchProfile();
      setUser(nextUser);
    } catch (error) {
      console.warn('refreshProfile pending backend integration', error);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      refreshProfile,
    }),
    [login, logout, refreshProfile, register, status, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
