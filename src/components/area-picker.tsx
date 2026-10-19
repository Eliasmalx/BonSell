import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { areas } from '@/constants/areas';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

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
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;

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
                  backgroundColor: selected ? theme.primary : theme.backgroundElement,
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
