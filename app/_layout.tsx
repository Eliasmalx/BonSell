import '@/i18n';

import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as ExpoThemeProvider, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { queryClient } from '@/lib/query-client';
import { AuthProvider, useAuth } from '@/lib/auth-provider';
import { ThemeProvider } from '@/contexts/theme-context';

/**
 * Routes a signed-out visitor may open without an account: the home feed, the
 * listing detail, and the tabs that render their own "sign in" prompt.
 */
function isPublicRoute(segments: readonly string[]): boolean {
  if (segments[0] !== '(tabs)') return false;
  const tab = segments[1];
  return (
    tab === undefined || tab === 'listing' || tab === 'favorites' || tab === 'chat'
  );
}

function AuthGate({ children }: { children: React.ReactNode }) {
  const { loading, user, onboardingCompleted, recoveryMode } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (loading) return;
    const inAuth = segments[0] === '(auth)';
    const authSegment = segments[1] as string | undefined;
    const isAuthenticated = !!user;

    // Password recovery takes priority: the user holds a temporary session and
    // must set a new password before entering the app.
    if (recoveryMode) {
      if (!(inAuth && authSegment === 'reset-password')) {
        router.replace('/(auth)/reset-password' as any);
      }
      return;
    }

    if (!isAuthenticated) {
      // Anyone can browse the public routes without an account.
      if (isPublicRoute(segments)) return;
      if (!inAuth || authSegment === 'onboarding') {
        router.replace('/(auth)/signin' as any);
      }
      return;
    }

    // Force onboarding on the first sign in.
    if (!onboardingCompleted) {
      if (!(inAuth && authSegment === 'onboarding')) {
        router.replace('/(auth)/onboarding' as any);
      }
      return;
    }

    if (inAuth) {
      router.replace('/(tabs)' as any);
    }
  }, [loading, user, onboardingCompleted, recoveryMode, segments, router]);

  if (loading) {
    return null;
  }

  return <>{children}</>;
}

function RootNavigation() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)/signin" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)/forgot-password" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)/reset-password" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)/callback" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)/onboarding" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <ThemeProvider>
            <InnerLayout />
          </ThemeProvider>
        </SafeAreaProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

function InnerLayout() {
  const scheme = useColorScheme();
  return (
    <ExpoThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <AuthGate>
          <RootNavigation />
        </AuthGate>
      </AuthProvider>
      <StatusBar style="auto" />
    </ExpoThemeProvider>
  );
}
