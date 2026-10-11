import { Pressable, StyleSheet, View } from 'react-native';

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
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={accessibilityLabel ? `${accessibilityLabel}: ${option.label}` : option.label}
              onPress={() => onChange(option.value)}
              style={[
                styles.chip,
                {
                  backgroundColor: selected ? theme.primary : theme.backgroundElement,
                  borderColor: selected ? theme.primary : theme.border,
                },
              ]}
            >
              <ThemedText
                variant="muted"
                style={{ color: selected ? theme.primaryContrast : theme.text }}
              >
                {option.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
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
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
});