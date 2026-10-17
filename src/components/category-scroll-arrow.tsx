import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet } from 'react-native';

import { Colors, Radius } from '@/constants/theme';

type CategoryScrollArrowProps = {
  direction: 'previous' | 'next';
  label: string;
  onPress: () => void;
  theme: typeof Colors.light | typeof Colors.dark;
};

export function CategoryScrollArrow({ direction, label, onPress, theme }: CategoryScrollArrowProps) {
  const [focused, setFocused] = useState(false);
  const icon = direction === 'previous' ? 'chevron-back' : 'chevron-forward';

  return (
    <Pressable
      onPress={onPress}
      onFocus={Platform.OS === 'web' ? () => setFocused(true) : undefined}
      onBlur={Platform.OS === 'web' ? () => setFocused(false) : undefined}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed, hovered }) => [
        styles.arrow,
        { backgroundColor: theme.surface, borderColor: theme.border },
        Platform.OS === 'web' && hovered && { shadowColor: theme.primary, shadowOpacity: 0.16, shadowRadius: 5 },
        Platform.OS === 'web' && focused && { borderColor: theme.primary, borderWidth: 2 },
        pressed && { opacity: 0.8 },
      ]}
    >
      <Ionicons name={icon} size={20} color={theme.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  arrow: {
    zIndex: 1,
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
