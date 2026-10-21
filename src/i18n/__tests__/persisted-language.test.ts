import AsyncStorage from '@react-native-async-storage/async-storage';

import i18n, { loadPersistedLanguage, setLanguage } from '@/i18n';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('persisted language', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await i18n.changeLanguage('en');
  });

  it('restores the language saved by setLanguage', async () => {
    await setLanguage('es');
    await i18n.changeLanguage('en'); // as after a restart on an English device
    await loadPersistedLanguage();
    expect(i18n.language).toBe('es');
  });

  it('keeps the current language when nothing was saved', async () => {
    await loadPersistedLanguage();
    expect(i18n.language).toBe('en');
  });

  it('ignores an unsupported saved value', async () => {
    await AsyncStorage.setItem('bonsell.language', 'fr');
    await loadPersistedLanguage();
    expect(i18n.language).toBe('en');
  });

  it('keeps the current language when storage fails', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('unavailable'));
    await expect(loadPersistedLanguage()).resolves.toBeUndefined();
    expect(i18n.language).toBe('en');
  });
});

describe('document language', () => {
  it('follows the active language on the web', async () => {
    // The React Native test environment has no DOM; stand in for the web one.
    const html = { lang: 'en' };
    (globalThis as { document?: unknown }).document = { documentElement: html };
    try {
      await i18n.changeLanguage('nl');
      expect(html.lang).toBe('nl');
    } finally {
      delete (globalThis as { document?: unknown }).document;
    }
  });
});
