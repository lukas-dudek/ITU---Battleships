import {
  createContext,
  useCallback,
  useContext,
  useEffect,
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
  guestLogin: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  // Start with loading to prevent premature guest login
  const [status, setStatus] = useState<AuthStatus>('loading');

  // Initialize user from localStorage on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('battleship_user');
    const token = localStorage.getItem('battleship_token');

    if (storedUser && token) {
      try {
        setUser(JSON.parse(storedUser));
        setStatus('ready');

        // Reconnect socket using stored token
        api.auth.reconnectSocket(token);

        // Verify token is still valid by fetching profile
        api.auth.fetchProfile().then(freshUser => {
          setUser(freshUser);
        }).catch(() => {
          // Token expired, clear everything
          setUser(null);
          setStatus('idle');
          localStorage.removeItem('battleship_user');
          localStorage.removeItem('battleship_token');
        });
      } catch (error) {
        console.error('Failed to restore user:', error);
        setStatus('idle');
      }
    } else {
      // No user found, we are idle and ready for guest login
      setStatus('idle');
    }
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    setStatus('loading');
    try {
      const nextUser = await api.auth.login(payload);
      setUser(nextUser);
      setStatus('ready');
    } catch (error) {
      setStatus('error');
      console.error('Login failed:', error);
      throw error;
    }
  }, []);

  const guestLogin = useCallback(async () => {
    setStatus('loading');
    try {
      const nextUser = await api.auth.guestLogin();
      setUser(nextUser);
      setStatus('ready');
    } catch (error) {
      setStatus('error');
      console.error('Guest login failed:', error);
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
      console.error('Registration failed:', error);
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    await api.auth.logout();
    setUser(null);
    setStatus('idle');
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      const nextUser = await api.auth.fetchProfile();
      setUser(nextUser);
      setStatus('ready');
    } catch (error) {
      console.warn('Failed to refresh profile:', error);
      // If refresh fails, user might be logged out
      setUser(null);
      setStatus('idle');
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      isAuthenticated: Boolean(user),
      login,
      register,
      guestLogin,
      logout,
      refreshProfile,
    }),
    [login, logout, refreshProfile, register, guestLogin, status, user],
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
