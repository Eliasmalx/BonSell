import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { detailStyles } from '@/features/listing-detail/components/styles';
import { radius, spacing, typeScale, useTheme } from '@/theme/tokens';

type ListingSummaryProps = {
  title: string;
  priceLabel: string;
  /** "Area · date", or empty. */
  meta: string;
  isFavorite: boolean;
  shareNotice: string | null;
  onShare: () => void;
  onToggleFavorite: () => void;
};

/** Price with the share and favorite buttons, then the title and "area · date". */
export function ListingSummary(props: ListingSummaryProps) {
  const { title, priceLabel, meta, isFavorite, shareNotice, onShare, onToggleFavorite } = props;
  const { t } = useTranslation();
  const { colors } = useTheme();
  const roundButton = ({ pressed }: { pressed: boolean }) => [
    styles.roundButton,
    { borderColor: colors.border, backgroundColor: colors.surface },
    pressed && detailStyles.pressed,
  ];

  return (
    <View style={styles.summary}>
      <View style={styles.priceRow}>
        <Text style={[styles.price, { color: colors.primary }]}>{priceLabel}</Text>
        <View style={styles.iconActions}>
          <Pressable
            onPress={onShare}
            accessibilityRole="button"
            accessibilityLabel={t('listing.share')}
            style={roundButton}
          >
            <Ionicons name="share-social-outline" size={22} color={colors.text} />
          </Pressable>
          <Pressable
            onPress={onToggleFavorite}
            accessibilityRole="button"
            accessibilityLabel={isFavorite ? t('listing.unfavorite') : t('listing.favorite')}
            accessibilityState={{ selected: isFavorite }}
            style={roundButton}
          >
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={22}
              color={isFavorite ? colors.accent : colors.text}
            />
          </Pressable>
        </View>
      </View>
      {shareNotice ? (
        <ThemedText variant="bodySmall" accessibilityLiveRegion="polite">
          {shareNotice}
        </ThemedText>
      ) : null}
      <ThemedText variant="h2">{title}</ThemedText>
      {meta ? (
        <View style={styles.metaRow}>
          <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
          <ThemedText variant="bodySmall">{meta}</ThemedText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { gap: spacing.two },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.two,
  },
  price: { ...typeScale.priceLarge, flexShrink: 1 },
  iconActions: { flexDirection: 'row', gap: spacing.two },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.one },
});
