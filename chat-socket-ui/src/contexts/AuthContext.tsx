import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  auth as authApi,
  pushTokens as pushTokensApi,
  setAuthToken,
  users as usersApi,
  type PushPlatform,
} from '@/lib/api';
import { log } from '@/lib/logger';
import { clearBadge, registerForPushAsync } from '@/lib/push';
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

// Currently registered push token (in-memory only; re-acquired on each sign-in).
let currentPushToken: string | null = null;

async function persistSession(session: StoredSession | null) {
  if (session) await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  else await AsyncStorage.removeItem(STORAGE_KEY);
}

function applySession(session: StoredSession) {
  setAuthToken(session.token);
  connectSocket(session.token);
}

async function syncPushToken() {
  log.info('push', 'syncPushToken called');
  try {
    const result = await registerForPushAsync();
    log.info('push', 'registerForPushAsync result', { ok: result.ok, reason: 'reason' in result ? result.reason : undefined });
    if (!result.ok) return;
    const platform: PushPlatform | null =
      Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : null;
    if (!platform) {
      log.warn('push', 'unknown platform', { os: Platform.OS });
      return;
    }
    try {
      await pushTokensApi.register(result.token, platform);
      currentPushToken = result.token;
      log.info('push', 'token registered with backend', { platform });
    } catch (e) {
      log.warn('push', 'backend register failed', { message: (e as Error).message });
    }
  } catch (e) {
    log.error('push', 'syncPushToken threw', { message: (e as Error).message });
  }
}

async function revokePushToken() {
  if (!currentPushToken) return;
  const token = currentPushToken;
  currentPushToken = null;
  try {
    await pushTokensApi.unregister(token);
    log.info('push', 'token revoked from backend');
  } catch (e) {
    // Auth is already gone by the time signOut fires this — best-effort only.
    log.warn('push', 'backend unregister failed', { message: (e as Error).message });
  }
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
            log.info('auth', 'session restored', { userId: me.id });
            syncPushToken();
          } catch (e) {
            log.warn('auth', 'stored session invalid, clearing', {
              message: (e as Error).message,
            });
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
    syncPushToken();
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
    // Revoke first while we still have a valid auth token.
    await revokePushToken();
    await clearBadge();
    setUser(null);
    setAuthToken(null);
    disconnectSocket();
    await persistSession(null);
  };

  const refreshUser = async () => {
    try {
      const me = await usersApi.me();
      setUser(me);
    } catch (e) {
      log.warn('auth', 'refreshUser failed', { message: (e as Error).message });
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
