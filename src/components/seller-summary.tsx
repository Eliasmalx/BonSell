import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { RatingSummary } from '@/components/rating-summary';
import { ThemedText } from '@/components/themed-text';
import { UserAvatar } from '@/components/user-avatar';
import { radius, spacing, useTheme } from '@/theme/tokens';
import { areaLabel } from '@/hooks/use-areas';

/** Public profile fields (profiles table); never phone or email. */
export type PublicProfile = {
  id: string;
  display_name: string | null;
  avatar_url?: string | null;
  area_id?: number | null;
  /** The profile's area, embedded by PUBLIC_PROFILE_FIELDS. */
  areas?: { slug: string } | null;
  created_at?: string | null;
  bio?: string | null;
  rating_avg?: number | string | null;
  rating_count?: number | null;
};

/** Select list for PublicProfile, reused by every query that shows a seller. */
export const PUBLIC_PROFILE_FIELDS =
  'id, display_name, avatar_url, area_id, areas (slug), created_at, bio, rating_avg, rating_count';

export function useProfileFacts(profile: PublicProfile | null | undefined) {
  const { t, i18n } = useTranslation();
  const areaSlug = profile?.areas?.slug;
  const area = areaSlug ? areaLabel(t, areaSlug) : undefined;
  const memberSince = profile?.created_at
    ? t('user.memberSince', {
        date: new Intl.DateTimeFormat(i18n.resolvedLanguage || 'en', {
          month: 'long',
          year: 'numeric',
        }).format(new Date(profile.created_at)),
      })
    : undefined;
  return {
    name: profile?.display_name || t('common.unknown'),
    facts: [area, memberSince].filter(Boolean).join(' · '),
    // numeric columns come back from PostgREST as strings.
    average: Number(profile?.rating_avg ?? 0),
    count: Number(profile?.rating_count ?? 0),
  };
}

type SellerSummaryProps = {
  profile: PublicProfile | null | undefined;
  onPress: () => void;
  /** Section label shown above (e.g. "Seller info"). */
  label?: string;
};

/** Tappable seller card: avatar, name, area · member since and rating. */
export function SellerSummary({ profile, onPress, label }: SellerSummaryProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { name, facts, average, count } = useProfileFacts(profile);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={name}
      accessibilityHint={t('user.viewProfile')}
      testID="seller-summary"
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
        pressed && styles.pressed,
      ]}
    >
      {label ? (
        <ThemedText variant="label" style={{ color: colors.textSecondary }}>
          {label}
        </ThemedText>
      ) : null}
      <View style={styles.row}>
        <UserAvatar name={profile?.display_name} url={profile?.avatar_url} size={52} />
        <View style={styles.info}>
          <ThemedText variant="h3" numberOfLines={1}>
            {name}
          </ThemedText>
          {facts ? (
            // Two lines: "Area · Member since <month year>" is long in Dutch and Spanish.
            <ThemedText variant="bodySmall" numberOfLines={2}>
              {facts}
            </ThemedText>
          ) : null}
          <RatingSummary average={average} count={count} />
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.four, gap: spacing.three },
  pressed: { opacity: 0.85 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.three },
  info: { flex: 1, minWidth: 0, gap: spacing.half },
});
