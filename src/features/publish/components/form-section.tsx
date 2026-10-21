import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { radius, spacing, useTheme } from '@/theme/tokens';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** A titled card of the publish form; reports its y position to scroll to errors. */
export function FormSection({
  icon,
  heading,
  onLayoutY,
  children,
}: {
  icon: IconName;
  heading: string;
  onLayoutY: (y: number) => void;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View
      onLayout={(event) => onLayoutY(event.nativeEvent.layout.y)}
      style={[styles.section, { borderColor: colors.border, backgroundColor: colors.surface }]}
    >
      <View style={styles.header}>
        <Ionicons name={icon} size={20} color={colors.primary} />
        <ThemedText variant="subtitle" accessibilityRole="header">
          {heading}
        </ThemedText>
      </View>
      {children}
    </View>
  );
}

/** Label, a chip group and its error. */
export function ChipField({
  label,
  error,
  children,
}: {
  label: string;
  error: string | null;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.chipField}>
      <ThemedText variant="label">{label}</ThemedText>
      {children}
      {error ? (
        <ThemedText variant="bodySmall" style={{ color: colors.error }}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.three, gap: spacing.three },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.two },
  chipField: { gap: spacing.two },
});
