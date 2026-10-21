import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet } from 'react-native';

import { radius, useTheme } from '@/theme/tokens';

type CategoryScrollArrowProps = {
  direction: 'previous' | 'next';
  label: string;
  onPress: () => void;
};

export function CategoryScrollArrow({ direction, label, onPress }: CategoryScrollArrowProps) {
  const { colors } = useTheme();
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
        { backgroundColor: colors.surface, borderColor: colors.border },
        Platform.OS === 'web' &&
          hovered && { shadowColor: colors.primary, shadowOpacity: 0.16, shadowRadius: 5 },
        Platform.OS === 'web' && focused && { borderColor: colors.primary, borderWidth: 2 },
        pressed && { opacity: 0.8 },
      ]}
    >
      <Ionicons name={icon} size={20} color={colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  arrow: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
