import { useTranslation } from 'react-i18next';
import { StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedButton } from '@/components/themed-button';
import { Spacing, Radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth-provider';
import { useTheme, ThemeMode } from '@/contexts/theme-context';

const LANGUAGE_KEY = 'bonsell_language';
const THEME_KEY = 'bonsell_theme';

export default function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const { signOut } = useAuth();
  const { mode, setMode } = useTheme();
  const [language, setLanguage] = useState(i18n.language || 'en');

  const handleLanguageChange = async (lang: string) => {
    setLanguage(lang);
    await i18n.changeLanguage(lang);
    try {
      await AsyncStorage.setItem(LANGUAGE_KEY, lang);
    } catch (e) {
      // ignore
    }
  };

  const handleThemeChange = async (newMode: ThemeMode) => {
    setMode(newMode);
    try {
      await AsyncStorage.setItem(THEME_KEY, newMode);
    } catch (e) {
      // ignore
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      t('auth.signout.confirm'),
      '',
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('profile.logout'), style: 'destructive', onPress: signOut },
      ]
    );
  };

  return (
    <Screen title={t('profile.settings')}>
      <ScrollView contentContainerStyle={styles.container}>
        <ThemedView style={styles.section}>
          <ThemedText variant="subtitle">{t('settings.language') || 'Language'}</ThemedText>
          <ThemedView style={styles.options}>
            <Pressable
              style={[styles.option, language === 'en' && styles.optionActive]}
              onPress={() => handleLanguageChange('en')}
            >
              <ThemedText style={language === 'en' && styles.optionTextActive}>English</ThemedText>
            </Pressable>
            <Pressable
              style={[styles.option, language === 'nl' && styles.optionActive]}
              onPress={() => handleLanguageChange('nl')}
            >
              <ThemedText style={language === 'nl' && styles.optionTextActive}>Nederlands</ThemedText>
            </Pressable>
            <Pressable
              style={[styles.option, language === 'es' && styles.optionActive]}
              onPress={() => handleLanguageChange('es')}
            >
              <ThemedText style={language === 'es' && styles.optionTextActive}>Español</ThemedText>
            </Pressable>
          </ThemedView>
        </ThemedView>

        <ThemedView style={styles.section}>
          <ThemedText variant="subtitle">{t('settings.theme') || 'Theme'}</ThemedText>
          <ThemedView style={styles.options}>
            <Pressable
              style={[styles.option, mode === 'system' && styles.optionActive]}
              onPress={() => handleThemeChange('system')}
            >
              <ThemedText style={mode === 'system' && styles.optionTextActive}>{t('settings.system') || 'System'}</ThemedText>
            </Pressable>
            <Pressable
              style={[styles.option, mode === 'light' && styles.optionActive]}
              onPress={() => handleThemeChange('light')}
            >
              <ThemedText style={mode === 'light' && styles.optionTextActive}>{t('settings.light') || 'Light'}</ThemedText>
            </Pressable>
            <Pressable
              style={[styles.option, mode === 'dark' && styles.optionActive]}
              onPress={() => handleThemeChange('dark')}
            >
              <ThemedText style={mode === 'dark' && styles.optionTextActive}>{t('settings.dark') || 'Dark'}</ThemedText>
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
    borderColor: '#ddd',
  },
  optionActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  optionTextActive: {
    color: 'white',
  },
});