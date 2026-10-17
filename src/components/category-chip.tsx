import { Ionicons } from '@expo/vector-icons';
import { ComponentProps, useState } from 'react';
import { Platform, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors, Radius, Spacing } from '@/constants/theme';

type CategoryChipProps = {
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  selected: boolean;
  onPress: () => void;
  theme: typeof Colors.light | typeof Colors.dark;
};

export function CategoryChip({ label, icon, selected, onPress, theme }: CategoryChipProps) {
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
      onPress={onPress}
      onFocus={Platform.OS === 'web' ? () => setFocused(true) : undefined}
      onBlur={Platform.OS === 'web' ? () => setFocused(false) : undefined}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      style={({ pressed, hovered }) => [
        styles.item,
        {
          backgroundColor: selected ? theme.primary : theme.backgroundElement,
          borderColor: selected ? theme.primary : theme.border,
        },
        Platform.OS === 'web' && hovered && { shadowColor: theme.primary, shadowOpacity: 0.16, shadowRadius: 5 },
        Platform.OS === 'web' && focused && { borderColor: theme.primary, borderWidth: 2 },
        pressed && { opacity: 0.8 },
      ]}
    >
      <Ionicons name={icon} size={18} color={selected ? theme.primaryContrast : theme.primary} />
      <ThemedText variant="label" style={[styles.label, { color: selected ? theme.primaryContrast : theme.text }]}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    minHeight: 56,
    minWidth: 72,
    maxWidth: 116,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: Radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
  },
  label: { textAlign: 'center', lineHeight: 16 },
});
