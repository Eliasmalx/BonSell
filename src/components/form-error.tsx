import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { radius, spacing, useTheme } from '@/theme/tokens';

/** A form-level error, announced to screen readers. Renders nothing without a message. */
export function FormError({ message, children }: { message: string | null; children?: ReactNode }) {
  const { colors } = useTheme();
  if (!message) return null;

  return (
    <View
      style={[styles.message, { borderColor: colors.error }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <ThemedText style={{ color: colors.error }}>{message}</ThemedText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  message: { borderWidth: 1, borderRadius: radius.md, padding: spacing.three, gap: spacing.two },
});
