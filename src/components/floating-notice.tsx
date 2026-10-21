import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { radius, spacing, useTheme } from '@/theme/tokens';

/**
 * A short message floating over the bottom of the screen (e.g. "could not save
 * this favorite"). Renders nothing when `message` is null. It does not block
 * touches and is announced by screen readers.
 */
export function FloatingNotice({ message }: { message: string | null }) {
  const { colors } = useTheme();
  if (!message) return null;

  return (
    <View pointerEvents="none" style={styles.wrapper}>
      <View
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[styles.notice, { backgroundColor: colors.text }]}
      >
        <ThemedText variant="bodySmall" style={{ color: colors.background }}>
          {message}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: spacing.four,
    right: spacing.four,
    bottom: spacing.four,
    alignItems: 'center',
  },
  notice: {
    maxWidth: 480,
    borderRadius: radius.md,
    paddingVertical: spacing.two,
    paddingHorizontal: spacing.three,
  },
});
