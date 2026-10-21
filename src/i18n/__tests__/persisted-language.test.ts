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
