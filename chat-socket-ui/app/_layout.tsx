import { useEffect, useRef } from 'react';
import { useColorScheme } from 'react-native';
import * as Linking from 'expo-linking';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TamaguiProvider, Theme } from 'tamagui';
import 'react-native-reanimated';

import tamaguiConfig from '../tamagui.config';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { dispatchIntent, intentFromUrl } from '@/lib/intent';
import { log } from '@/lib/logger';
import { consumePendingIntent, setPendingIntent } from '@/lib/pendingIntent';
import { subscribeToNotificationTaps } from '@/lib/push';
import { useThemeTokens } from '@/theme/useThemeTokens';

function AuthRedirector() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const lastSessionState = useRef<boolean | null>(null);

  useEffect(() => {
    if (loading) return;

    const isSignedIn = !!user;
    const wasSignedIn = lastSessionState.current;

    if (wasSignedIn !== null && wasSignedIn !== isSignedIn) {
      router.replace(isSignedIn ? '/(tabs)/chats' : '/(auth)/login');
    }

    if (isSignedIn && segments[0] === '(auth)') {
      router.replace('/(tabs)/chats');
    }
    if (!isSignedIn && segments.length > 0 && segments[0] !== '(auth)') {
      router.replace('/(auth)/login');
    }

    // Replay any intent that arrived while the user was signed out.
    if (isSignedIn) {
      const pending = consumePendingIntent();
      if (pending) {
        log.info('intent', 'replaying pending intent after sign-in', pending);
        dispatchIntent(pending);
      }
    }

    lastSessionState.current = isSignedIn;
  }, [user, loading, segments, router]);

  return null;
}

/** Wires notification taps into the intent layer (cold start + runtime). */
function PushTapHandler() {
  const { user, loading } = useAuth();
  const userRef = useRef(user);
  userRef.current = user;

  useEffect(() => {
    if (loading) return;
    return subscribeToNotificationTaps({ isSignedIn: () => !!userRef.current });
  }, [loading]);

  return null;
}

/** Wires deep-link URLs (cold start + runtime) into the intent layer. */
function DeepLinkHandler() {
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    const handle = (url: string | null) => {
      if (!url) return;
      const intent = intentFromUrl(url);
      if (!intent) {
        log.debug('intent', 'unhandled url', { url });
        return;
      }
      if (user) {
        dispatchIntent(intent);
      } else {
        log.info('intent', 'deferring intent until sign-in', intent);
        setPendingIntent(intent);
      }
    };

    Linking.getInitialURL().then(handle);
    const sub = Linking.addEventListener('url', (evt) => handle(evt.url));
    return () => sub.remove();
  }, [user, loading]);

  return null;
}

function ThemedStack() {
  const t = useThemeTokens();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: t.surface },
        headerTitleStyle: { color: t.textPrimary, fontWeight: '600', fontSize: 17 },
        headerTintColor: t.accent,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: t.background },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="chat/[id]" options={{ title: 'Chat' }} />
      <Stack.Screen
        name="new-chat"
        options={{ title: 'New Chat', presentation: 'modal' }}
      />
      <Stack.Screen
        name="new-group"
        options={{ title: 'New Group', presentation: 'modal' }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const scheme = useColorScheme();
  const themeName = scheme === 'dark' ? 'dark' : 'light';

  return (
    <TamaguiProvider config={tamaguiConfig} defaultTheme={themeName}>
      <Theme name={themeName}>
        <SafeAreaProvider>
          <AuthProvider>
            <AuthRedirector />
            <DeepLinkHandler />
            <PushTapHandler />
            <ThemedStack />
            <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          </AuthProvider>
        </SafeAreaProvider>
      </Theme>
    </TamaguiProvider>
  );
}
