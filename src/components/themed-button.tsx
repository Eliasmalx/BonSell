import { Platform, Pressable, StyleSheet, Text, TextStyle, View } from 'react-native';
import { ReactNode, useState } from 'react';

import { Radius, Spacing } from '@/constants/theme';
import { typeScale, useTheme } from '@/theme/tokens';

import { resolveFontStyle } from '@/components/themed-text';

type ThemedButtonProps = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  fullWidth?: boolean;
  variant?: 'primary' | 'secondary' | 'outline';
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
    variant === 'primary'
      ? disabled
        ? theme.border
        : theme.primary
      : variant === 'secondary'
        ? disabled
        ? theme.primarySoft
          : theme.accent
        : 'transparent';

  const textColor =
    variant === 'outline'
      ? disabled
        ? theme.textSecondary
        : theme.primary
      : variant === 'secondary'
        ? theme.onAccent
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
        Platform.OS === 'web' && hovered && !disabled && {
          shadowColor: theme.primary,
          shadowOpacity: 0.18,
          shadowRadius: 5,
        },
        Platform.OS === 'web' && focused && !disabled && {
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
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    minHeight: 48,
    flexDirection: 'row',
    gap: Spacing.two,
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
