import { useEffect, useRef } from 'react';
import { useColorScheme } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TamaguiProvider, Theme } from 'tamagui';
import 'react-native-reanimated';

import tamaguiConfig from '../tamagui.config';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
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

    lastSessionState.current = isSignedIn;
  }, [user, loading, segments, router]);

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
            <ThemedStack />
            <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          </AuthProvider>
        </SafeAreaProvider>
      </Theme>
    </TamaguiProvider>
  );
}
