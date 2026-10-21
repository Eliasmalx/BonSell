import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import es from './locales/es.json';
import nl from './locales/nl.json';

export const supportedLanguages = ['en', 'nl', 'es'] as const;
export type SupportedLanguage = (typeof supportedLanguages)[number];

export const defaultLanguage: SupportedLanguage = 'en';

const LANGUAGE_STORAGE_KEY = 'bonsell.language';

export function isSupportedLanguage(value: string): value is SupportedLanguage {
  return (supportedLanguages as readonly string[]).includes(value);
}

function detectDeviceLanguage(): SupportedLanguage {
  for (const locale of getLocales()) {
    const code = locale.languageCode;
    if (code && isSupportedLanguage(code)) {
      return code;
    }
  }
  return defaultLanguage;
}

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: {
      en: { translation: en },
      nl: { translation: nl },
      es: { translation: es },
    },
    lng: detectDeviceLanguage(),
    fallbackLng: defaultLanguage,
    supportedLngs: supportedLanguages,
    interpolation: { escapeValue: false },
    returnNull: false,
    initAsync: false,
  });
}

// Web: screen readers pronounce the page with the language in <html lang>
// (app/+html.tsx renders "en" at build time).
function syncDocumentLanguage(language: string) {
  if (typeof document !== 'undefined') document.documentElement.lang = language;
}
syncDocumentLanguage(i18n.language);
i18n.on('languageChanged', syncDocumentLanguage);

/**
 * Restores the language chosen by the user, if any. Called once at startup;
 * a storage failure keeps the device language.
 */
export async function loadPersistedLanguage(): Promise<void> {
  const saved = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY).catch(() => null);
  if (saved && isSupportedLanguage(saved) && saved !== i18n.language) {
    await i18n.changeLanguage(saved);
  }
}

/** Changes the active language and persists the choice. */
export async function setLanguage(language: SupportedLanguage): Promise<void> {
  await i18n.changeLanguage(language);
  await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language);
}

export type TranslationKeys = typeof en;

export default i18n;
