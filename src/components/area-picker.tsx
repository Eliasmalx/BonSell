import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { areas } from '@/constants/areas';
import { radius, spacing, useTheme } from '@/theme/tokens';

type AreaPickerProps = {
  label?: string;
  /** Selected area id as a string, or null when nothing is selected. */
  value: string | null;
  onChange: (value: string) => void;
};

/**
 * Native single-select for areas. Replaces the web-only `<select>` used before
 * so onboarding also works on iOS/Android.
 */
export function AreaPicker({ label, value, onChange }: AreaPickerProps) {
  const { colors: theme } = useTheme();

  return (
    <View style={styles.container}>
      {label ? <ThemedText variant="label">{label}</ThemedText> : null}
      <View style={styles.options}>
        {areas.map((area) => {
          const selected = value === String(area.id);
          return (
            <Pressable
              key={area.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onChange(String(area.id))}
              style={[
                styles.chip,
                {
                  backgroundColor: selected ? theme.primary : theme.surface,
                  borderColor: selected ? theme.primary : theme.border,
                },
              ]}
            >
              <ThemedText
                variant="muted"
                style={{ color: selected ? theme.primaryContrast : theme.text }}
              >
                {area.label}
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
    gap: spacing.half,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.two,
  },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: spacing.one,
    paddingHorizontal: spacing.three,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
