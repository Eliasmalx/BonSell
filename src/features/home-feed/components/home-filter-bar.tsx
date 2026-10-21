import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { FocusPressable } from '@/components/focus-pressable';
import { ThemedText } from '@/components/themed-text';
import type { FilterChip } from '@/features/home-feed/hooks/use-home-filters';
import { radius, spacing, useTheme } from '@/theme/tokens';

type HomeFilterBarProps = {
  /** Filters set in the panel (area, price, sort), shown as a badge. */
  panelCount: number;
  chips: FilterChip[];
  onOpenPanel: () => void;
  onClearFilters: () => void;
};

/** The "Filters" button, the active filters as removable chips and "Clear filters". */
export function HomeFilterBar({
  panelCount,
  chips,
  onOpenPanel,
  onClearFilters,
}: HomeFilterBarProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const active = panelCount > 0;

  return (
    <View style={styles.row}>
      <FocusPressable
        onPress={onOpenPanel}
        accessibilityRole="button"
        accessibilityLabel={
          active ? t('home.filtersWithCount', { count: panelCount }) : t('home.filters')
        }
        style={({ pressed }) => [
          styles.filtersButton,
          {
            borderColor: colors.primary,
            backgroundColor: active ? colors.primarySoft : 'transparent',
          },
          pressed && styles.pressed,
        ]}
      >
        <Ionicons name="options-outline" size={18} color={colors.primary} />
        <ThemedText
          variant="label"
          style={{ color: active ? colors.onPrimarySoft : colors.primary }}
        >
          {t('home.filters')}
        </ThemedText>
        {active ? (
          <View style={[styles.countBadge, { backgroundColor: colors.primary }]}>
            <ThemedText variant="caption" style={{ color: colors.primaryContrast }}>
              {panelCount}
            </ThemedText>
          </View>
        ) : null}
      </FocusPressable>
      {chips.map((chip) => (
        <FocusPressable
          key={chip.key}
          onPress={chip.onRemove}
          accessibilityRole="button"
          accessibilityLabel={t('home.removeFilter', { label: chip.label })}
          style={({ pressed }) => [
            styles.chip,
            { backgroundColor: colors.primarySoft },
            pressed && styles.pressed,
          ]}
        >
          <ThemedText variant="label" style={{ color: colors.onPrimarySoft }}>
            {chip.label}
          </ThemedText>
          <Ionicons name="close-circle" size={18} color={colors.primary} />
        </FocusPressable>
      ))}
      {chips.length > 1 ? (
        <FocusPressable
          onPress={onClearFilters}
          accessibilityRole="button"
          style={({ pressed }) => [styles.clearAll, pressed && styles.pressed]}
        >
          <ThemedText variant="label" style={{ color: colors.primary }}>
            {t('home.clearFilters')}
          </ThemedText>
        </FocusPressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.two,
    marginTop: spacing.three,
  },
  filtersButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.one,
    minHeight: 44,
    paddingHorizontal: spacing.three,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  countBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: spacing.one,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.one,
    minHeight: 44,
    paddingHorizontal: spacing.three,
    borderRadius: radius.pill,
  },
  clearAll: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.two },
  pressed: { opacity: 0.8 },
});
