import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { auth as authApi, setAuthToken, users as usersApi } from '@/lib/api';
import { connectSocket, disconnectSocket } from '@/lib/socket';
import type { AuthResponse, UserSummary } from '@/lib/types';

const STORAGE_KEY = 'chat-socket.session.v1';

type StoredSession = Pick<AuthResponse, 'token' | 'userId' | 'email' | 'displayName'>;

type AuthContextValue = {
  user: UserSummary | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (
    email: string,
    password: string,
    displayName: string,
  ) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function persistSession(session: StoredSession | null) {
  if (session) await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  else await AsyncStorage.removeItem(STORAGE_KEY);
}

function applySession(session: StoredSession) {
  setAuthToken(session.token);
  connectSocket(session.token);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const session = JSON.parse(raw) as StoredSession;
          applySession(session);
          // Verify the token is still valid; if not, clear it.
          try {
            const me = await usersApi.me();
            setUser(me);
          } catch {
            setAuthToken(null);
            disconnectSocket();
            await persistSession(null);
          }
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const finishAuth = async (res: AuthResponse) => {
    const session: StoredSession = {
      token: res.token,
      userId: res.userId,
      email: res.email,
      displayName: res.displayName,
    };
    await persistSession(session);
    applySession(session);
    setUser({ id: res.userId, email: res.email, displayName: res.displayName });
  };

  const signIn: AuthContextValue['signIn'] = async (email, password) => {
    try {
      const res = await authApi.login(email, password);
      await finishAuth(res);
      return { error: null };
    } catch (e) {
      return { error: e as Error };
    }
  };

  const signUp: AuthContextValue['signUp'] = async (email, password, displayName) => {
    try {
      const res = await authApi.signup(email, password, displayName);
      await finishAuth(res);
      return { error: null };
    } catch (e) {
      return { error: e as Error };
    }
  };

  const signOut = async () => {
    setUser(null);
    setAuthToken(null);
    disconnectSocket();
    await persistSession(null);
  };

  const refreshUser = async () => {
    try {
      const me = await usersApi.me();
      setUser(me);
    } catch {
      // ignore — caller will retry or sign out
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
