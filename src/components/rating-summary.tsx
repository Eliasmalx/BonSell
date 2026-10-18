import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { spacing, useTheme } from '@/theme/tokens';

type RatingSummaryProps = {
  /** Average rating (0–5); profiles.rating_avg. */
  average: number;
  /** Number of ratings; profiles.rating_count. */
  count: number;
};

/** "★ 4.8 · 12 ratings", or "No ratings yet". */
export function RatingSummary({ average, count }: RatingSummaryProps) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();

  if (count <= 0) {
    return (
      <View style={styles.row}>
        <Ionicons name="star-outline" size={14} color={colors.textSecondary} />
        <ThemedText variant="bodySmall">{t('user.noRatings')}</ThemedText>
      </View>
    );
  }

  const averageLabel = new Intl.NumberFormat(i18n.resolvedLanguage || 'en', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(average);

  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={t('user.ratingLabel', { average: averageLabel, count })}
    >
      {/* Highlight star with dark text next to it, per the design system. */}
      <Ionicons name="star" size={14} color={colors.highlight} />
      <ThemedText variant="bodySmall" style={{ color: colors.text }}>
        {averageLabel}
      </ThemedText>
      <ThemedText variant="bodySmall">· {t('user.ratingCount', { count })}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.one, flexWrap: 'wrap' },
});
