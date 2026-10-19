import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export type SelectOption = {
  value: string;
  label: string;
};

type ThemedSelectProps = {
  label?: string;
  options: SelectOption[];
  value: string | null;
  onChange: (value: string) => void;
  accessibilityLabel?: string;
};

/**
 * Native single-select rendered as themeable chips. Replaces the web-only
 * `<select>` element so the app also works on iOS/Android.
 */
export function ThemedSelect({
  label,
  options,
  value,
  onChange,
  accessibilityLabel,
}: ThemedSelectProps) {
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;

  return (
    <View style={styles.container}>
      {label ? <ThemedText variant="label">{label}</ThemedText> : null}
      <View style={styles.options}>
        {options.map((option) => {
          const selected = value === option.value;
          return (
            <SelectChip
              key={option.value}
              label={option.label}
              selected={selected}
              theme={theme}
              accessibilityLabel={
                accessibilityLabel ? `${accessibilityLabel}: ${option.label}` : option.label
              }
              onPress={() => onChange(option.value)}
            />
          );
        })}
      </View>
    </View>
  );
}

type SelectChipProps = {
  label: string;
  selected: boolean;
  theme: typeof Colors.light | typeof Colors.dark;
  accessibilityLabel: string;
  onPress: () => void;
};

function SelectChip({ label, selected, theme, accessibilityLabel, onPress }: SelectChipProps) {
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onFocus={Platform.OS === 'web' ? () => setFocused(true) : undefined}
      onBlur={Platform.OS === 'web' ? () => setFocused(false) : undefined}
      style={({ pressed, hovered }) => [
        styles.chip,
        {
          backgroundColor: selected ? theme.primary : theme.backgroundElement,
          borderColor: selected ? theme.primary : theme.border,
        },
        Platform.OS === 'web' &&
          hovered && {
            shadowColor: theme.primary,
            shadowOpacity: 0.18,
            shadowRadius: 5,
          },
        Platform.OS === 'web' && focused && { borderColor: theme.primary, borderWidth: 2 },
        pressed && { opacity: 0.78 },
      ]}
    >
      <ThemedText variant="muted" style={{ color: selected ? theme.primaryContrast : theme.text }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.half,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
});
