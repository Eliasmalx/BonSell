import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { ListingDetail } from '@/features/listing-detail/api';
import { areaLabel } from '@/hooks/use-areas';
import { getCategoryIcon } from '@/hooks/use-categories';
import { fontFamily, spacing, useTheme } from '@/theme/tokens';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** listings.condition values -> publish.conditions.* i18n keys. */
const CONDITION_KEYS: Record<string, string> = {
  new: 'new',
  like_new: 'likeNew',
  good: 'good',
  fair: 'fair',
  poor: 'poor',
};

/** The description and the details list (category, area, condition, negotiable). */
export function ListingAbout({ listing }: { listing: ListingDetail }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const categorySlug = listing.categories?.slug;
  const areaSlug = listing.areas?.slug;
  const conditionKey = listing.condition ? CONDITION_KEYS[listing.condition] : undefined;

  return (
    <>
      <View style={styles.section}>
        <ThemedText variant="h3">{t('listing.description')}</ThemedText>
        <ThemedText>{listing.description || t('listing.noDescription')}</ThemedText>
      </View>
      <View style={styles.section}>
        <ThemedText variant="h3">{t('listing.details')}</ThemedText>
        <View style={[styles.list, { borderColor: colors.border }]}>
          {categorySlug ? (
            <DetailRow
              icon={getCategoryIcon(categorySlug)}
              label={t('publish.categoryLabel')}
              value={t(`categories.${categorySlug}`)}
            />
          ) : null}
          {areaSlug ? (
            <DetailRow
              icon="location-outline"
              label={t('publish.areaLabel')}
              value={areaLabel(t, areaSlug)}
            />
          ) : null}
          {conditionKey ? (
            <DetailRow
              icon="sparkles-outline"
              label={t('publish.conditionLabel')}
              value={t(`publish.conditions.${conditionKey}`)}
            />
          ) : null}
          {listing.is_negotiable ? (
            <DetailRow
              icon="pricetag-outline"
              label={t('publish.priceLabel')}
              value={t('listing.negotiable')}
            />
          ) : null}
        </View>
      </View>
    </>
  );
}

function DetailRow({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={18} color={colors.primary} />
      <ThemedText variant="bodySmall" style={styles.label}>
        {label}
      </ThemedText>
      <ThemedText style={styles.value}>{value}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.two },
  list: { borderTopWidth: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.two,
    paddingVertical: spacing.two,
    minHeight: 44,
  },
  label: { flex: 1 },
  value: { flexShrink: 1, textAlign: 'right', fontFamily: fontFamily.medium },
});
