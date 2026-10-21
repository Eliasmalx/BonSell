import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { RatingSummary } from '@/components/rating-summary';
import { ReviewList } from '@/components/review-list';
import { useProfileFacts } from '@/components/seller-summary';
import { ThemedText } from '@/components/themed-text';
import { UserAvatar } from '@/components/user-avatar';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import type { PublicProfile } from '@/lib/public-profile';
import type { Review } from '@/lib/ratings';
import { spacing, useTheme } from '@/theme/tokens';

type SellerProfileHeaderProps = {
  profile: PublicProfile;
  reviews: Review[];
};

/** Who the seller is (centered on phones), their bio, latest reviews and the listings title. */
export function SellerProfileHeader({ profile, reviews }: SellerProfileHeaderProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { isMobile } = useResponsiveLayout();
  const { name, facts, average, count } = useProfileFacts(profile);

  return (
    <View style={styles.header}>
      <View style={[styles.identity, !isMobile && styles.identityRow]}>
        <UserAvatar
          name={profile.display_name}
          url={profile.avatar_url}
          size={isMobile ? 80 : 96}
        />
        <View style={[styles.identityText, isMobile && styles.identityTextCentered]}>
          <ThemedText variant="h1" style={isMobile && styles.centered}>
            {name}
          </ThemedText>
          {facts ? (
            <ThemedText variant="bodySmall" style={isMobile && styles.centered}>
              {facts}
            </ThemedText>
          ) : null}
          <RatingSummary average={average} count={count} />
        </View>
      </View>

      {profile.bio ? (
        <View style={[styles.section, { borderColor: colors.border }]}>
          <ThemedText variant="h3">{t('user.about')}</ThemedText>
          <ThemedText>{profile.bio}</ThemedText>
        </View>
      ) : null}

      {reviews.length > 0 ? (
        <View style={[styles.section, { borderColor: colors.border }]}>
          <ThemedText variant="h3">{t('ratings.reviews')}</ThemedText>
          <ReviewList reviews={reviews} />
        </View>
      ) : null}

      <ThemedText variant="h3" style={styles.listingsTitle}>
        {t('user.listings', { name })}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.four, paddingBottom: spacing.three },
  identity: { alignItems: 'center', gap: spacing.three },
  identityRow: { flexDirection: 'row', gap: spacing.four },
  identityText: { gap: spacing.one, flexShrink: 1 },
  identityTextCentered: { alignItems: 'center' },
  centered: { textAlign: 'center' },
  section: { gap: spacing.two, borderTopWidth: 1, paddingTop: spacing.four },
  listingsTitle: { marginTop: spacing.two },
});
