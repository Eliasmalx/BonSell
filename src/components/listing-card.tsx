import { Ionicons } from '@expo/vector-icons';
import { ComponentProps, useState } from 'react';
import { Platform, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { fontFamily, typography } from '@/theme/tokens';

const PLACEHOLDER_IMAGE = require('../../assets/brand/app-icon-1024.png');

export type ListingCardProps = {
  title: string;
  priceLabel: string;
  categoryLabel?: string;
  categoryIcon: ComponentProps<typeof Ionicons>['name'];
  areaLabel?: string;
  dateLabel: string;
  imageUrl?: string | null;
  horizontalMargin?: number;
  onPress: () => void;
  accessibilityLabel: string;
};

export function ListingCard({
  title,
  priceLabel,
  categoryLabel,
  categoryIcon,
  areaLabel,
  dateLabel,
  imageUrl,
  horizontalMargin = 0,
  onPress,
  accessibilityLabel,
}: ListingCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [focused, setFocused] = useState(false);
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;

  return (
    <Pressable
      onPress={onPress}
      onFocus={Platform.OS === 'web' ? () => setFocused(true) : undefined}
      onBlur={Platform.OS === 'web' ? () => setFocused(false) : undefined}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed, hovered }) => [
        styles.card,
        horizontalMargin > 0 && { marginHorizontal: horizontalMargin },
        { backgroundColor: theme.backgroundElement, borderColor: theme.border },
        Platform.OS === 'web' && hovered && { shadowColor: theme.primary, shadowOpacity: 0.16, shadowRadius: 6 },
        Platform.OS === 'web' && focused && { borderColor: theme.primary, borderWidth: 2 },
        pressed && { opacity: 0.9 },
      ]}
    >
      <View style={[styles.imageFrame, { backgroundColor: theme.primarySoft }]}>
        <Image
          source={imageUrl && !imageFailed ? { uri: imageUrl } : PLACEHOLDER_IMAGE}
          style={styles.image}
          resizeMode={imageUrl && !imageFailed ? 'cover' : 'contain'}
          onError={() => setImageFailed(true)}
        />
      </View>
      <View style={styles.content}>
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
          {title}
        </Text>
        <Text style={[styles.price, { color: theme.primary }]}>{priceLabel}</Text>
        <View style={styles.meta}>
          {categoryLabel ? (
            <View style={styles.metaItem}>
              <Ionicons name={categoryIcon} size={14} color={theme.textSecondary} />
              <Text style={[styles.metaText, { color: theme.textSecondary }]} numberOfLines={1}>
                {categoryLabel}
              </Text>
            </View>
          ) : null}
          {areaLabel ? (
            <View style={styles.metaItem}>
              <Ionicons name="location-outline" size={14} color={theme.textSecondary} />
              <Text style={[styles.metaText, { color: theme.textSecondary }]} numberOfLines={1}>
                {areaLabel}
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.date, { color: theme.textSecondary }]}>{dateLabel}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: Radius.lg,
    overflow: 'hidden',
    marginBottom: Spacing.three,
    borderWidth: 1,
  },
  imageFrame: {
    width: '100%',
    aspectRatio: 4 / 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: '100%', height: '100%' },
  content: { padding: Spacing.three, gap: Spacing.one },
  title: { fontFamily: fontFamily.semibold, fontSize: typography.fontSize.muted, lineHeight: 20 },
  price: { fontFamily: fontFamily.bold, fontSize: typography.fontSize.subtitle, lineHeight: typography.lineHeight.subtitle },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, marginTop: Spacing.one },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, flexShrink: 1 },
  metaText: { fontFamily: fontFamily.regular, fontSize: typography.fontSize.label, lineHeight: typography.lineHeight.label },
  date: { fontFamily: fontFamily.regular, fontSize: typography.fontSize.label, lineHeight: typography.lineHeight.label },
});
