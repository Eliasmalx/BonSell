import { Platform, Pressable, StyleSheet, Text, TextStyle, View } from 'react-native';
import { ReactNode, useState } from 'react';

import { radius, spacing, typeScale, useTheme } from '@/theme/tokens';

import { resolveFontStyle } from '@/components/themed-text';

type ThemedButtonProps = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  fullWidth?: boolean;
  /** Turquoise primary for the main action, outline for the others (design system). */
  variant?: 'primary' | 'outline';
  style?: TextStyle;
  icon?: ReactNode;
  accessibilityLabel?: string;
};

export function ThemedButton({
  title,
  onPress,
  disabled = false,
  fullWidth = false,
  variant = 'primary',
  style,
  icon,
  accessibilityLabel,
}: ThemedButtonProps) {
  const { colors: theme } = useTheme();
  const [focused, setFocused] = useState(false);

  const backgroundColor =
    variant === 'primary' ? (disabled ? theme.border : theme.primary) : 'transparent';

  const textColor =
    variant === 'outline'
      ? disabled
        ? theme.textSecondary
        : theme.primary
      : theme.primaryContrast;

  const borderColor = variant === 'outline' ? (disabled ? theme.border : theme.primary) : undefined;

  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      onFocus={Platform.OS === 'web' ? () => setFocused(true) : undefined}
      onBlur={Platform.OS === 'web' ? () => setFocused(false) : undefined}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      style={({ pressed, hovered }) => [
        styles.container,
        { backgroundColor, borderColor },
        fullWidth && styles.fullWidth,
        disabled && styles.disabled,
        Platform.OS === 'web' &&
          hovered &&
          !disabled && {
            shadowColor: theme.primary,
            shadowOpacity: 0.18,
            shadowRadius: 5,
          },
        Platform.OS === 'web' &&
          focused &&
          !disabled && {
            borderColor: theme.primary,
            borderWidth: 2,
          },
        pressed && !disabled && { opacity: 0.78 },
      ]}
    >
      {icon && <View style={styles.iconContainer}>{icon}</View>}
      <Text style={[styles.text, { color: textColor }, resolveFontStyle(style)]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.two,
    paddingHorizontal: spacing.four,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    minHeight: 48,
    flexDirection: 'row',
    gap: spacing.two,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.6,
  },
  text: {
    ...typeScale.button,
    // Long labels (e.g. Dutch) wrap instead of overflowing the button.
    flexShrink: 1,
    textAlign: 'center',
  },
  iconContainer: {
    // Not `flex: 0`: react-native-web turns it into a 0% flex-basis, which
    // collapses the icon box and draws the icon over the label.
    flexShrink: 0,
  },
});
