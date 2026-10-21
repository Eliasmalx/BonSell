import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { StarRating } from '@/components/star-rating';
import { ThemedText } from '@/components/themed-text';
import { UserAvatar } from '@/components/user-avatar';
import type { Review } from '@/lib/ratings';
import { fontFamily, spacing, useTheme } from '@/theme/tokens';

/** Latest reviews on a public profile: reviewer, stars, date and comment. */
export function ReviewList({ reviews }: { reviews: Review[] }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const formatDate = (date: string) =>
    new Intl.DateTimeFormat(i18n.resolvedLanguage || 'en', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(date));

  return (
    <View style={styles.list}>
      {reviews.map((review) => (
        <View
          key={review.id}
          style={[styles.item, { borderColor: colors.border }]}
          testID="review-item"
        >
          <View style={styles.header}>
            <UserAvatar
              name={review.reviewer?.display_name}
              url={review.reviewer?.avatar_url}
              size={36}
            />
            <View style={styles.meta}>
              <ThemedText variant="body" numberOfLines={1} style={styles.name}>
                {review.reviewer?.display_name || t('common.unknown')}
              </ThemedText>
              <View style={styles.starsRow}>
                <StarRating rating={review.rating} size={14} />
                <ThemedText variant="caption">{formatDate(review.created_at)}</ThemedText>
              </View>
            </View>
          </View>
          {review.comment ? <ThemedText>{review.comment}</ThemedText> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.two },
  item: { borderTopWidth: 1, paddingTop: spacing.three, gap: spacing.two },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.two },
  meta: { flex: 1, minWidth: 0, gap: spacing.half },
  name: { fontFamily: fontFamily.semibold },
  starsRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.two, flexWrap: 'wrap' },
});
