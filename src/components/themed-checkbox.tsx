import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { radius, spacing, useTheme } from '@/theme/tokens';

type ThemedCheckboxProps = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

/** Cross-platform checkbox row (web, iOS and Android). */
export function ThemedCheckbox({ label, checked, onChange }: ThemedCheckboxProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={() => onChange(!checked)}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      style={[
        styles.row,
        {
          borderColor: checked ? colors.primary : colors.border,
          backgroundColor: checked ? colors.primarySoft : colors.background,
        },
      ]}
    >
      <Ionicons
        name={checked ? 'checkbox' : 'square-outline'}
        size={22}
        color={checked ? colors.primary : colors.textSecondary}
      />
      <ThemedText style={styles.label}>{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.two,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.two,
  },
  label: { flexShrink: 1 },
});
