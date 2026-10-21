import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { RatingSummary } from '@/components/rating-summary';
import { useProfileFacts } from '@/components/seller-summary';
import { ThemedButton } from '@/components/themed-button';
import { ThemedText } from '@/components/themed-text';
import { UserAvatar } from '@/components/user-avatar';
import type { PublicProfile } from '@/lib/public-profile';
import { spacing } from '@/theme/tokens';

type ProfileHeaderProps = {
  profile: PublicProfile | null;
  /** Shown while the profile has no display name (e.g. the sign-in email). */
  fallbackName: string;
  userId: string;
};

/** What other users see (avatar, name, area, rating), with "Edit" and "View public profile". */
export function ProfileHeader({ profile, fallbackName, userId }: ProfileHeaderProps) {
  const { t } = useTranslation();
  const { name, facts, average, count } = useProfileFacts(profile);
  const displayName = profile?.display_name ? name : fallbackName;

  return (
    <View style={styles.header}>
      <View style={styles.identity}>
        <UserAvatar name={displayName} url={profile?.avatar_url} size={72} />
        <View style={styles.identityText}>
          <ThemedText variant="h2" numberOfLines={2}>
            {displayName}
          </ThemedText>
          {facts ? <ThemedText variant="bodySmall">{facts}</ThemedText> : null}
          <RatingSummary average={average} count={count} />
        </View>
      </View>
      <View style={styles.actions}>
        <View style={styles.action}>
          <ThemedButton
            title={t('profile.edit')}
            onPress={() => router.push('/profile/edit')}
            variant="outline"
            fullWidth
          />
        </View>
        <View style={styles.action}>
          <ThemedButton
            title={t('profile.viewPublic')}
            onPress={() => router.push(`/user/${userId}`)}
            variant="outline"
            fullWidth
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.three },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.three },
  identityText: { flex: 1, minWidth: 0, gap: spacing.half },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.two },
  action: { flexGrow: 1, flexBasis: 140 },
});
