import { Pressable, StyleSheet, Text, TextStyle } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

type ThemedButtonProps = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  fullWidth?: boolean;
  variant?: 'primary' | 'secondary' | 'outline';
  style?: TextStyle;
};

export function ThemedButton({
  title,
  onPress,
  disabled = false,
  fullWidth = false,
  variant = 'primary',
  style,
}: ThemedButtonProps) {
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;

  const backgroundColor =
    variant === 'primary'
      ? disabled
        ? theme.border
        : theme.primary
    : variant === 'secondary'
      ? disabled
        ? theme.backgroundSelected
        : theme.accent
    : 'transparent';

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
      disabled={disabled}
      accessibilityRole="button"
      style={[
        styles.container,
        { backgroundColor, borderColor },
        fullWidth && styles.fullWidth,
        disabled && styles.disabled,
      ]}
    >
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
});