import { Pressable, StyleSheet, Text, TextStyle, View } from 'react-native';
import { ReactNode } from 'react';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/theme/tokens';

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
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      style={[
        styles.container,
        { backgroundColor, borderColor },
        fullWidth && styles.fullWidth,
        disabled && styles.disabled,
      ]}
    >
      {icon && <View style={styles.iconContainer}>{icon}</View>}
      <Text style={[styles.text, { color: textColor }, style]}>{title}</Text>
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
    fontSize: 16,
    fontWeight: '600',
  },
  iconContainer: {
    flex: 0,
  },
});
