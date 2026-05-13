import { useEffect, useRef } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import 'react-native-reanimated';

import { AuthProvider, useAuth } from '@/contexts/AuthContext';

function AuthRedirector() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const lastSessionState = useRef<boolean | null>(null);

  useEffect(() => {
    if (loading) return;

    const isSignedIn = !!user;
    const wasSignedIn = lastSessionState.current;

    // Only redirect on actual sign-in / sign-out transitions, not on every render.
    // Initial routing is handled by app/index.tsx.
    if (wasSignedIn !== null && wasSignedIn !== isSignedIn) {
      router.replace(isSignedIn ? '/(tabs)/chats' : '/(auth)/login');
    }

    // Also: if user is signed in but somehow lands on an auth screen, push them out.
    if (isSignedIn && segments[0] === '(auth)') {
      router.replace('/(tabs)/chats');
    }
    // And if signed out but on a protected screen.
    if (!isSignedIn && segments.length > 0 && segments[0] !== '(auth)') {
      router.replace('/(auth)/login');
    }

    lastSessionState.current = isSignedIn;
  }, [user, loading, segments, router]);

  return null;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AuthRedirector />
        <Stack>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="chat/[id]" options={{ title: 'Chat' }} />
          <Stack.Screen name="new-chat" options={{ title: 'New Chat', presentation: 'modal' }} />
          <Stack.Screen name="new-group" options={{ title: 'New Group', presentation: 'modal' }} />
        </Stack>
        <StatusBar style="auto" />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
