import { useTranslation } from 'react-i18next';
import { StyleSheet, ScrollView, Pressable, Alert, Platform } from 'react-native';
import { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedButton } from '@/components/themed-button';
import { Colors, Spacing, Radius } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/lib/auth-provider';
import { useTheme, ThemeMode } from '@/contexts/theme-context';
import {
  isSupportedLanguage,
  setLanguage as persistLanguage,
  type SupportedLanguage,
} from '@/i18n';

const THEME_KEY = 'bonsell_theme';

export default function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const { signOut } = useAuth();
  const { mode, setMode } = useTheme();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;
  const resolvedLanguage = i18n.resolvedLanguage ?? '';
  const initialLanguage: SupportedLanguage = isSupportedLanguage(resolvedLanguage)
    ? resolvedLanguage
    : 'en';
  const [language, setSelectedLanguage] = useState<SupportedLanguage>(initialLanguage);

  const handleLanguageChange = async (lang: SupportedLanguage) => {
    setSelectedLanguage(lang);
    await persistLanguage(lang);
  };

  const handleThemeChange = async (newMode: ThemeMode) => {
    setMode(newMode);
    try {
      await AsyncStorage.setItem(THEME_KEY, newMode);
    } catch {
      // ignore
    }
  };

  const completeSignOut = async () => {
    await signOut();
    router.replace('/(auth)/signin' as any);
  };

  const handleSignOut = () => {
    const message = t('auth.signout.confirm');

    if (Platform.OS === 'web') {
      if (globalThis.confirm(message)) void completeSignOut();
      return;
    }

    Alert.alert(message, '', [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('profile.logout'), style: 'destructive', onPress: () => void completeSignOut() },
    ]);
  };

  return (
    <Screen title={t('profile.settings')}>
      <ScrollView contentContainerStyle={styles.container}>
        <ThemedView style={styles.section}>
          <ThemedText variant="subtitle">{t('settings.language')}</ThemedText>
          <ThemedView style={styles.options}>
            <Pressable
              style={({ pressed }) => [
                styles.option,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                  opacity: pressed ? 0.75 : 1,
                },
                language === 'en' && {
                  backgroundColor: theme.backgroundSelected,
                  borderColor: theme.primary,
                },
              ]}
              onPress={() => handleLanguageChange('en')}
              accessibilityRole="radio"
              accessibilityLabel={t('settings.languageOption', { language: t('settings.english') })}
              accessibilityState={{ selected: language === 'en' }}
            >
              <ThemedText>{t('settings.english')}</ThemedText>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.option,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                  opacity: pressed ? 0.75 : 1,
                },
                language === 'nl' && {
                  backgroundColor: theme.backgroundSelected,
                  borderColor: theme.primary,
                },
              ]}
              onPress={() => handleLanguageChange('nl')}
              accessibilityRole="radio"
              accessibilityLabel={t('settings.languageOption', { language: t('settings.dutch') })}
              accessibilityState={{ selected: language === 'nl' }}
            >
              <ThemedText>{t('settings.dutch')}</ThemedText>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.option,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                  opacity: pressed ? 0.75 : 1,
                },
                language === 'es' && {
                  backgroundColor: theme.backgroundSelected,
                  borderColor: theme.primary,
                },
              ]}
              onPress={() => handleLanguageChange('es')}
              accessibilityRole="radio"
              accessibilityLabel={t('settings.languageOption', { language: t('settings.spanish') })}
              accessibilityState={{ selected: language === 'es' }}
            >
              <ThemedText>{t('settings.spanish')}</ThemedText>
            </Pressable>
          </ThemedView>
        </ThemedView>

        <ThemedView style={styles.section}>
          <ThemedText variant="subtitle">{t('settings.theme')}</ThemedText>
          <ThemedView style={styles.options}>
            <Pressable
              style={({ pressed }) => [
                styles.option,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                  opacity: pressed ? 0.75 : 1,
                },
                mode === 'system' && {
                  backgroundColor: theme.backgroundSelected,
                  borderColor: theme.primary,
                },
              ]}
              onPress={() => handleThemeChange('system')}
              accessibilityRole="radio"
              accessibilityLabel={t('settings.themeOption', { theme: t('settings.system') })}
              accessibilityState={{ selected: mode === 'system' }}
            >
              <ThemedText>{t('settings.system')}</ThemedText>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.option,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                  opacity: pressed ? 0.75 : 1,
                },
                mode === 'light' && {
                  backgroundColor: theme.backgroundSelected,
                  borderColor: theme.primary,
                },
              ]}
              onPress={() => handleThemeChange('light')}
              accessibilityRole="radio"
              accessibilityLabel={t('settings.themeOption', { theme: t('settings.light') })}
              accessibilityState={{ selected: mode === 'light' }}
            >
              <ThemedText>{t('settings.light')}</ThemedText>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.option,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                  opacity: pressed ? 0.75 : 1,
                },
                mode === 'dark' && {
                  backgroundColor: theme.backgroundSelected,
                  borderColor: theme.primary,
                },
              ]}
              onPress={() => handleThemeChange('dark')}
              accessibilityRole="radio"
              accessibilityLabel={t('settings.themeOption', { theme: t('settings.dark') })}
              accessibilityState={{ selected: mode === 'dark' }}
            >
              <ThemedText>{t('settings.dark')}</ThemedText>
            </Pressable>
          </ThemedView>
        </ThemedView>

        <ThemedView style={styles.section}>
          <ThemedButton
            title={t('profile.logout')}
            onPress={handleSignOut}
            variant="secondary"
            fullWidth
          />
        </ThemedView>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.four,
    gap: Spacing.four,
  },
  section: {
    gap: Spacing.two,
  },
  options: {
    gap: Spacing.one,
  },
  option: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
});
