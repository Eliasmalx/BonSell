import { useTranslation } from 'react-i18next';

import { SettingsRow, SettingsSection } from '@/components/settings-row';
import { ThemedSelect } from '@/components/themed-select';
import type { ThemeMode } from '@/contexts/theme-context';
import { isSupportedLanguage, setLanguage, type SupportedLanguage } from '@/i18n';
import { useTheme } from '@/theme/tokens';

/** Language and theme; both are remembered on the device. */
export function ProfilePreferences() {
  const { t, i18n } = useTranslation();
  const { mode, setMode } = useTheme();
  const resolved = i18n.resolvedLanguage ?? '';
  const language: SupportedLanguage = isSupportedLanguage(resolved) ? resolved : 'en';

  return (
    <SettingsSection title={t('profile.preferences')}>
      <SettingsRow icon="language-outline" label={t('settings.language')} divider={false}>
        <ThemedSelect
          value={language}
          onChange={(value) => {
            if (isSupportedLanguage(value)) void setLanguage(value);
          }}
          accessibilityLabel={t('settings.language')}
          options={[
            { value: 'en', label: t('settings.english') },
            { value: 'nl', label: t('settings.dutch') },
            { value: 'es', label: t('settings.spanish') },
          ]}
        />
      </SettingsRow>
      <SettingsRow icon="contrast-outline" label={t('settings.theme')}>
        <ThemedSelect
          value={mode}
          onChange={(value) => setMode(value as ThemeMode)}
          accessibilityLabel={t('settings.theme')}
          options={[
            { value: 'system', label: t('settings.system') },
            { value: 'light', label: t('settings.light') },
            { value: 'dark', label: t('settings.dark') },
          ]}
        />
      </SettingsRow>
    </SettingsSection>
  );
}
