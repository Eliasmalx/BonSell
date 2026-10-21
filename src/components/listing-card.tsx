import { Ionicons } from '@expo/vector-icons';
import { ComponentProps, useState } from 'react';
import { Image } from 'expo-image';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { ListingImagePlaceholder } from '@/components/listing-image-placeholder';
import { fontFamily, radius, spacing, typeScale, useTheme } from '@/theme/tokens';

const TITLE_LINES = 2;
const TITLE_LINE_HEIGHT = 20;

export type ListingCardProps = {
  title: string;
  priceLabel: string;
  categoryLabel?: string;
  categoryIcon: ComponentProps<typeof Ionicons>['name'];
  areaLabel?: string;
  dateLabel: string;
  imageUrl?: string | null;
  onPress: () => void;
  accessibilityLabel: string;
  /** Favorite toggle on the photo; hidden when no handler is given. */
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  favoriteLabel?: string;
};

/**
 * Listing card for grids: 4:3 photo with the category chip and favorite button,
 * then price, a two-line title and "area · date". Fills its grid cell width.
 */
export function ListingCard({
  title,
  priceLabel,
  categoryLabel,
  categoryIcon,
  areaLabel,
  dateLabel,
  imageUrl,
  onPress,
  accessibilityLabel,
  isFavorite = false,
  onToggleFavorite,
  favoriteLabel,
}: ListingCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [focused, setFocused] = useState(false);
  const { colors } = useTheme();
  const showPhoto = Boolean(imageUrl) && !imageFailed;
  const meta = [areaLabel, dateLabel].filter(Boolean).join(' · ');

  // The favorite button is a sibling drawn over the card, not a child: a button
  // inside the card's button is invalid HTML on web and nests touch targets.
  return (
    <View style={styles.wrapper}>
      <Pressable
        onPress={onPress}
        onFocus={Platform.OS === 'web' ? () => setFocused(true) : undefined}
        onBlur={Platform.OS === 'web' ? () => setFocused(false) : undefined}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed, hovered }) => [
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: focused ? colors.primary : colors.surface,
          },
          Platform.OS === 'web' &&
            hovered && {
              shadowColor: colors.text,
              shadowOpacity: 0.12,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 4 },
            },
          pressed && styles.pressed,
        ]}
      >
        <View style={[styles.imageFrame, { backgroundColor: colors.primarySoft }]}>
          {showPhoto ? (
            <Image
              source={{ uri: imageUrl! }}
              style={styles.image}
              contentFit="cover"
              onError={() => setImageFailed(true)}
              accessibilityIgnoresInvertColors
            />
          ) : (
            <ListingImagePlaceholder style={styles.image} />
          )}
          {categoryLabel ? (
            // Leaves room for the favorite button so the two never overlap.
            <View style={[styles.chipRow, onToggleFavorite && styles.chipRowWithFavorite]}>
              <View style={[styles.chip, { backgroundColor: colors.surface }]}>
                <Ionicons name={categoryIcon} size={12} color={colors.primary} />
                <Text style={[styles.chipText, { color: colors.text }]} numberOfLines={1}>
                  {categoryLabel}
                </Text>
              </View>
            </View>
          ) : null}
        </View>
        <View style={styles.content}>
          <Text style={[styles.price, { color: colors.primary }]} numberOfLines={1}>
            {priceLabel}
          </Text>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={TITLE_LINES}>
            {title}
          </Text>
          {meta ? (
            <View style={styles.meta}>
              {areaLabel ? (
                <Ionicons name="location-outline" size={13} color={colors.textSecondary} />
              ) : null}
              <Text style={[styles.metaText, { color: colors.textSecondary }]} numberOfLines={1}>
                {meta}
              </Text>
            </View>
          ) : null}
        </View>
      </Pressable>
      {onToggleFavorite ? (
        <Pressable
          onPress={onToggleFavorite}
          hitSlop={spacing.one}
          accessibilityRole="button"
          accessibilityLabel={favoriteLabel}
          accessibilityState={{ selected: isFavorite }}
          testID="listing-card-favorite"
          style={({ pressed }) => [
            styles.favorite,
            { backgroundColor: colors.surface },
            pressed && styles.pressed,
          ]}
        >
          <Ionicons
            name={isFavorite ? 'heart' : 'heart-outline'}
            size={20}
            color={isFavorite ? colors.accent : colors.text}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

const FAVORITE_SIZE = 36;
const CARD_BORDER = 2;
const CARD_PADDING = spacing.two;
/** Distance from the card's outer edge to the photo's inner corner area. */
const PHOTO_INSET = CARD_BORDER + CARD_PADDING + spacing.one;

const styles = StyleSheet.create({
  wrapper: { width: '100%' },
  card: {
    width: '100%',
    borderRadius: radius.lg,
    borderWidth: CARD_BORDER,
    padding: CARD_PADDING,
    gap: spacing.two,
  },
  pressed: { opacity: 0.85 },
  imageFrame: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: radius.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: '100%', height: '100%' },
  chipRow: {
    position: 'absolute',
    top: spacing.two,
    left: spacing.two,
    right: spacing.two,
    flexDirection: 'row',
  },
  chipRowWithFavorite: {
    right: spacing.one + FAVORITE_SIZE + spacing.one,
  },
  chip: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.one,
    paddingHorizontal: spacing.two,
    paddingVertical: spacing.half,
    borderRadius: radius.pill,
  },
  chipText: { ...typeScale.caption, flexShrink: 1, fontSize: 12, lineHeight: 16 },
  favorite: {
    position: 'absolute',
    top: PHOTO_INSET,
    right: PHOTO_INSET,
    width: FAVORITE_SIZE,
    height: FAVORITE_SIZE,
    borderRadius: FAVORITE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { gap: spacing.half, paddingHorizontal: spacing.one, paddingBottom: spacing.one },
  price: { fontFamily: fontFamily.bold, fontSize: 18, lineHeight: 24, letterSpacing: -0.25 },
  title: {
    fontFamily: fontFamily.medium,
    fontSize: 15,
    lineHeight: TITLE_LINE_HEIGHT,
    // Reserve two lines so cards in the same row line up.
    minHeight: TITLE_LINES * TITLE_LINE_HEIGHT,
  },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.one, marginTop: spacing.half },
  metaText: { ...typeScale.caption, fontFamily: fontFamily.regular, flexShrink: 1 },
});
