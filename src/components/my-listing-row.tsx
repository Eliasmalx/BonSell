import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ListingImagePlaceholder } from '@/components/listing-image-placeholder';
import { statusActions, type OwnListing, type StatusChange } from '@/lib/my-listings';
import { fontFamily, radius, spacing, typeScale, useTheme } from '@/theme/tokens';

type MyListingRowProps = {
  listing: OwnListing;
  priceLabel: string;
  dateLabel: string;
  busy: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onChangeStatus: (status: StatusChange) => void;
  onDelete: () => void;
};

const ACTION_LABELS: Record<StatusChange, string> = {
  sold: 'listing.markSold',
  paused: 'listing.pause',
  active: 'listing.reactivate',
};

/** One of the owner's listings: cover, title, price, status badge and quick actions. */
export function MyListingRow({
  listing,
  priceLabel,
  dateLabel,
  busy,
  onOpen,
  onEdit,
  onChangeStatus,
  onDelete,
}: MyListingRowProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [imageFailed, setImageFailed] = useState(false);

  // Yellow highlight always takes dark text (design system).
  const badge = {
    active: { background: colors.primarySoft, text: colors.onPrimarySoft },
    paused: { background: colors.highlight, text: colors.onHighlight },
    sold: { background: colors.border, text: colors.text },
    expired: { background: colors.border, text: colors.textSecondary },
  }[listing.status];

  return (
    <View
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
      testID="my-listing-row"
    >
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`${listing.title}, ${priceLabel}, ${t(`listing.status.${listing.status}`)}`}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
      >
        {listing.coverUrl && !imageFailed ? (
          <Image
            source={{ uri: listing.coverUrl }}
            style={styles.cover}
            contentFit="cover"
            onError={() => setImageFailed(true)}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <ListingImagePlaceholder markSize={24} style={styles.cover} />
        )}
        <View style={styles.info}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
            {listing.title}
          </Text>
          <Text style={[styles.price, { color: colors.primary }]}>{priceLabel}</Text>
          <View style={styles.metaRow}>
            <View style={[styles.badge, { backgroundColor: badge.background }]}>
              <Text style={[styles.badgeText, { color: badge.text }]}>
                {t(`listing.status.${listing.status}`)}
              </Text>
            </View>
            <Text style={[styles.date, { color: colors.textSecondary }]}>{dateLabel}</Text>
          </View>
        </View>
      </Pressable>

      <View style={styles.actions}>
        <ActionButton
          icon="create-outline"
          label={t('listing.edit')}
          accessibilityLabel={`${t('listing.edit')} ${listing.title}`}
          onPress={onEdit}
          disabled={busy}
        />
        {statusActions(listing.status).map((status) => (
          <ActionButton
            key={status}
            icon={
              status === 'sold'
                ? 'checkmark-done-outline'
                : status === 'paused'
                  ? 'pause-outline'
                  : 'play-outline'
            }
            label={t(ACTION_LABELS[status])}
            accessibilityLabel={`${t(ACTION_LABELS[status])} ${listing.title}`}
            onPress={() => onChangeStatus(status)}
            disabled={busy}
          />
        ))}
        <Pressable
          onPress={onDelete}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={`${t('listing.delete')} ${listing.title}`}
          style={({ pressed }) => [
            styles.delete,
            { borderColor: colors.border },
            pressed && styles.pressed,
            busy && styles.disabled,
          ]}
        >
          <Ionicons name="trash-outline" size={20} color={colors.error} />
        </Pressable>
      </View>
    </View>
  );
}

function ActionButton({
  icon,
  label,
  accessibilityLabel,
  onPress,
  disabled,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  disabled: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.action,
        { borderColor: colors.primary },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Ionicons name={icon} size={18} color={colors.primary} />
      <Text style={[styles.actionText, { color: colors.primary }]}>{label}</Text>
    </Pressable>
  );
}

const COVER_SIZE = 84;

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.three, gap: spacing.three },
  main: { flexDirection: 'row', gap: spacing.three },
  cover: { width: COVER_SIZE, height: COVER_SIZE, borderRadius: radius.md, overflow: 'hidden' },
  info: { flex: 1, minWidth: 0, gap: spacing.one },
  title: { ...typeScale.body, fontFamily: fontFamily.semibold },
  price: { ...typeScale.body, fontFamily: fontFamily.bold },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.two },
  badge: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.two,
    paddingVertical: spacing.half,
  },
  badgeText: { ...typeScale.caption, fontFamily: fontFamily.semibold },
  date: { ...typeScale.caption, fontFamily: fontFamily.regular },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.two },
  action: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.one,
    paddingHorizontal: spacing.three,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  actionText: { ...typeScale.caption, fontFamily: fontFamily.semibold, fontSize: 14 },
  delete: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 22,
    marginLeft: 'auto',
  },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.5 },
});
