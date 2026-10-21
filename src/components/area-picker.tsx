import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ThemedButton } from '@/components/themed-button';
import { ThemedText } from '@/components/themed-text';
import { areaLabel, useAreas } from '@/hooks/use-areas';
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
  const { t } = useTranslation();
  const { colors: theme } = useTheme();
  const { data: areas, isPending, isError, refetch } = useAreas();

  return (
    <View style={styles.container}>
      {label ? <ThemedText variant="label">{label}</ThemedText> : null}
      {isPending ? (
        <ActivityIndicator color={theme.primary} accessibilityLabel={t('common.loading')} />
      ) : null}
      {isError ? (
        <View style={styles.error}>
          <ThemedText variant="muted">{t('home.areasError')}</ThemedText>
          <ThemedButton title={t('home.retry')} onPress={() => void refetch()} variant="outline" />
        </View>
      ) : null}
      <View style={styles.options}>
        {(areas ?? []).map((area) => {
          const selected = value === area.id;
          return (
            <Pressable
              key={area.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onChange(area.id)}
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
                {areaLabel(t, area.slug)}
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
  error: { gap: spacing.two, alignItems: 'flex-start' },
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
