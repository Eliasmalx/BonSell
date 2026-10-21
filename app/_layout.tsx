import { loadPersistedLanguage } from '@/i18n';

import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as ExpoThemeProvider } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthGate } from '@/components/auth-gate';
import { queryClient } from '@/lib/query-client';
import { AuthProvider } from '@/lib/auth-provider';
import { initMonitoring, withMonitoring } from '@/lib/monitoring';
import { ThemeProvider } from '@/contexts/theme-context';
import { fontFiles, useTheme } from '@/theme/tokens';

// Before anything renders, so startup crashes are reported too.
initMonitoring();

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

function RootLayout() {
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

export default withMonitoring(RootLayout);

function InnerLayout() {
  const { colors, scheme } = useTheme();
  // React Navigation paints containers and transitions with these: use the brand
  // palette so no stock greys flash between screens.
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      notification: colors.accent,
    },
  };
  return (
    <ExpoThemeProvider value={navigationTheme}>
      <AuthProvider>
        <AuthGate>
          <RootNavigation />
        </AuthGate>
      </AuthProvider>
      <StatusBar style="auto" />
    </ExpoThemeProvider>
  );
}
