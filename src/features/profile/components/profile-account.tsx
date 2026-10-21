import type { User } from '@supabase/supabase-js';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, Platform } from 'react-native';

import { SettingsRow, SettingsSection } from '@/components/settings-row';
import { useAuth } from '@/lib/auth-provider';
import { formatPhoneForInput } from '@/lib/phone';

/** How the user signs in (email or phone, never public), password and sign out. */
export function ProfileAccount({ user }: { user: User }) {
  const { t } = useTranslation();
  const { signOut } = useAuth();

  const confirmSignOut = () => {
    const completeSignOut = async () => {
      await signOut();
      router.replace('/(auth)/signin');
    };
    // Native Alert does nothing on the web (themed dialogs: roadmap 3.1).
    if (Platform.OS === 'web') {
      if (globalThis.confirm(t('auth.signout.confirm'))) void completeSignOut();
      return;
    }
    Alert.alert(t('auth.signout.confirm'), '', [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('profile.logout'), style: 'destructive', onPress: () => void completeSignOut() },
    ]);
  };

  return (
    <SettingsSection title={t('profile.account')}>
      {/* Accounts sign in with either an email + password or a phone + SMS code. */}
      {user.email ? (
        <SettingsRow
          icon="mail-outline"
          label={t('profile.email')}
          description={t('profile.emailPrivate')}
          value={user.email}
          divider={false}
        />
      ) : (
        <SettingsRow
          icon="phone-portrait-outline"
          label={t('profile.signInPhone')}
          description={t('profile.emailPrivate')}
          value={user.phone ? formatPhoneForInput(`+${user.phone.replace(/^\+/, '')}`) : ''}
          divider={false}
        />
      )}
      {user.email ? (
        <SettingsRow
          icon="key-outline"
          label={t('profile.changePassword')}
          onPress={() => router.push('/profile/change-password')}
        />
      ) : null}
      <SettingsRow
        icon="log-out-outline"
        label={t('profile.logout')}
        onPress={confirmSignOut}
        destructive
      />
    </SettingsSection>
  );
}
