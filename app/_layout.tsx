import { loadPersistedLanguage } from '@/i18n';

import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { QueryClientProvider } from '@tanstack/react-query';
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider as ExpoThemeProvider,
  usePathname,
  useRouter,
  useSegments,
} from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorState, LoadingState } from '@/components/states';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { queryClient } from '@/lib/query-client';
import { AuthProvider, useAuth } from '@/lib/auth-provider';
import { signInHref, takePendingReturnTo } from '@/lib/return-to';
import { isLegalRoute, isPublicRoute } from '@/lib/routing';
import { ThemeProvider } from '@/contexts/theme-context';
import { fontFiles, useTheme } from '@/theme/tokens';

// Keep the native splash visible until the brand fonts are ready.
SplashScreen.preventAutoHideAsync().catch(() => {});

// Only the five weights the type scale uses are bundled.
const brandFonts = {
  [fontFiles.regular]: PlusJakartaSans_400Regular,
  [fontFiles.medium]: PlusJakartaSans_500Medium,
  [fontFiles.semibold]: PlusJakartaSans_600SemiBold,
  [fontFiles.bold]: PlusJakartaSans_700Bold,
  [fontFiles.extrabold]: PlusJakartaSans_800ExtraBold,
};

function AuthGate({ children }: { children: React.ReactNode }) {
  const { loading, user, onboardingCompleted, recoveryMode, authCheckFailed, retryAuthCheck } =
    useAuth();
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const segments = useSegments();
  const pathname = usePathname();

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
        // Come back to the protected page after signing in.
        router.replace(signInHref(inAuth ? null : pathname) as any);
      }
      return;
    }

    // Force onboarding on the first sign in (the legal pages stay readable).
    if (!onboardingCompleted) {
      if (isLegalRoute(segments)) return;
      if (!(inAuth && authSegment === 'onboarding')) {
        router.replace('/(auth)/onboarding' as any);
      }
      return;
    }

    if (inAuth) {
      // Back to where the visitor was asked to sign in, or the home feed.
      router.replace((takePendingReturnTo() ?? '/(tabs)') as any);
    }
  }, [loading, user, onboardingCompleted, recoveryMode, segments, pathname, router]);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {authCheckFailed ? (
          <ErrorState
            icon="cloud-offline-outline"
            title={t('auth.checkFailed.title')}
            description={t('auth.checkFailed.description')}
            actionLabel={t('common.retry')}
            onAction={retryAuthCheck}
          />
        ) : (
          <LoadingState />
        )}
      </View>
    );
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
  const [fontsLoaded, fontError] = useFonts(brandFonts);
  const fontsReady = fontsLoaded || !!fontError;
  // The language chosen in Profile, so the first frame is not in the device language.
  const [languageReady, setLanguageReady] = useState(false);
  const ready = fontsReady && languageReady;

  useEffect(() => {
    loadPersistedLanguage()
      .catch(() => {})
      .finally(() => setLanguageReady(true));
  }, []);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  // Rendering nothing until the fonts resolve avoids a layout shift on web.
  // If loading fails, the token stacks fall back to system-ui.
  if (!ready) return null;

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
