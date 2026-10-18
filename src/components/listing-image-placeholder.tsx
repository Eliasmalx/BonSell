import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Logo } from '@/components/logo';
import { useTheme } from '@/theme/tokens';

type ListingImagePlaceholderProps = {
  /** Brand mark height; pick it for the slot (thumbnail, card, gallery). */
  markSize?: number;
  /** Size and shape of the slot it replaces (width/height, borderRadius…). */
  style?: StyleProp<ViewStyle>;
};

/**
 * Shown where a listing photo is missing or fails to load: the small brand mark
 * centered on the neutral background token. Decorative only; the surrounding
 * card or screen carries the listing's accessible label.
 */
export function ListingImagePlaceholder({ markSize = 40, style }: ListingImagePlaceholderProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[styles.frame, { backgroundColor: colors.background }, style]}
      testID="listing-image-placeholder"
    >
      <Logo variant="mark" height={markSize} decorative style={styles.mark} />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  // Logo aligns to the start by default.
  mark: { alignSelf: 'center' },
});
