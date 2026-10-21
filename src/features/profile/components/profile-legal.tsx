import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Linking } from 'react-native';

import { SettingsRow, SettingsSection } from '@/components/settings-row';
import { LEGAL_CONTACT_EMAIL } from '@/constants/legal';

/** Privacy policy, terms and the contact address for questions and abuse reports. */
export function ProfileLegal() {
  const { t } = useTranslation();

  return (
    <SettingsSection title={t('legal.section')}>
      <SettingsRow
        icon="shield-outline"
        label={t('legal.privacy.title')}
        onPress={() => router.push('/privacy')}
        divider={false}
      />
      <SettingsRow
        icon="document-text-outline"
        label={t('legal.terms.title')}
        onPress={() => router.push('/terms')}
      />
      <SettingsRow
        icon="mail-outline"
        label={t('legal.contact')}
        description={t('legal.contactDescription')}
        value={LEGAL_CONTACT_EMAIL}
        onPress={() => void Linking.openURL(`mailto:${LEGAL_CONTACT_EMAIL}`)}
      />
    </SettingsSection>
  );
}
