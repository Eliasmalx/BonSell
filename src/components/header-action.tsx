import { ReactNode, useState } from 'react';
import { Platform, Pressable, StyleSheet } from 'react-native';
import { radius, spacing, type ThemeColors } from '@/theme/tokens';

type Theme = ThemeColors;

type HeaderActionProps = {
  accessibilityLabel: string;
  active?: boolean;
  emphasis?: boolean;
  onPress: () => void;
  theme: Theme;
  children: ReactNode;
};

export function HeaderAction({
  accessibilityLabel,
  active = false,
  emphasis = false,
  onPress,
  theme,
  children,
}: HeaderActionProps) {
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
      onPress={onPress}
      onFocus={Platform.OS === 'web' ? () => setFocused(true) : undefined}
      onBlur={Platform.OS === 'web' ? () => setFocused(false) : undefined}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed, hovered }) => [
        styles.action,
        active && { backgroundColor: emphasis ? theme.primary : theme.primarySoft },
        Platform.OS === 'web' &&
          hovered && { shadowColor: theme.primary, shadowOpacity: 0.18, shadowRadius: 5 },
        Platform.OS === 'web' && focused && { borderColor: theme.primary, borderWidth: 2 },
        pressed && { opacity: 0.78 },
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  action: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: spacing.two,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.one,
  },
});
