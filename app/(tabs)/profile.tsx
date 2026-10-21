import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Switch } from 'react-native';

import { Screen } from '@/components/screen';
import { SettingsRow, SettingsSection } from '@/components/settings-row';
import { ErrorState, LoadingState } from '@/components/states';
import { ProfileAccount } from '@/features/profile/components/profile-account';
import { ProfileHeader } from '@/features/profile/components/profile-header';
import { ProfileLegal } from '@/features/profile/components/profile-legal';
import { ProfilePreferences } from '@/features/profile/components/profile-preferences';
import { useOwnProfile } from '@/features/profile/hooks/use-own-profile';
import { useAuth } from '@/lib/auth-provider';
import { spacing, useTheme } from '@/theme/tokens';

/** Own profile hub: public summary, activity, privacy, preferences and account. */
export default function ProfileScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { user } = useAuth();
  const own = useOwnProfile(user?.id);

  if (own.loading || !user) {
    return (
      <Screen title={t('profile.title')}>
        <LoadingState />
      </Screen>
    );
  }

  if (own.failed || !own.data) {
    return (
      <Screen title={t('profile.title')}>
        <ErrorState
          title={t('common.error')}
          actionLabel={t('common.retry')}
          onAction={own.retry}
        />
      </Screen>
    );
  }

  const { profile, activeCount, phoneRevealed, hasPhone } = own.data;

  return (
    <Screen title={t('profile.title')}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <ProfileHeader
          profile={profile}
          fallbackName={user.email || t('common.unknown')}
          userId={user.id}
        />

        <SettingsSection title={t('profile.activity')}>
          <SettingsRow
            icon="pricetags-outline"
            label={t('profile.myListings')}
            value={
              activeCount === null ? undefined : t('profile.activeListings', { count: activeCount })
            }
            onPress={() => router.push('/(tabs)/my-listings')}
            divider={false}
          />
          <SettingsRow
            icon="heart-outline"
            label={t('profile.favorites')}
            onPress={() => router.push('/(tabs)/favorites')}
          />
        </SettingsSection>

        <SettingsSection title={t('profile.privacy')}>
          <SettingsRow
            icon="logo-whatsapp"
            label={t('profile.phoneRevealed')}
            description={
              own.phoneError
                ? t('profile.phoneRevealedError')
                : hasPhone
                  ? t('profile.phoneRevealedDesc')
                  : t('profile.phoneRevealedNeedsPhone')
            }
            // Without a number there is nothing to show: send them to add one.
            onPress={hasPhone ? undefined : () => router.push('/profile/edit')}
            divider={false}
            trailing={
              <Switch
                value={hasPhone && phoneRevealed}
                onValueChange={own.setPhoneRevealed}
                disabled={own.savingPhone || !hasPhone}
                trackColor={{ true: colors.primary, false: colors.border }}
                accessibilityLabel={t('profile.phoneRevealed')}
              />
            }
          />
        </SettingsSection>

        <ProfilePreferences />
        <ProfileLegal />
        <ProfileAccount user={user} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.four, paddingTop: spacing.two, paddingBottom: spacing.five },
});
