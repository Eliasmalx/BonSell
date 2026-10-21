import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedButton } from '@/components/themed-button';
import { ThemedSelect } from '@/components/themed-select';
import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { priceRangeError, type HomeFilters, type SortOption } from '@/lib/listing-search';
import { nextPriceInput } from '@/lib/price';
import { radius, spacing, useTheme } from '@/theme/tokens';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { areaLabel, useAreas } from '@/hooks/use-areas';

/** What the panel edits; search and category have their own controls on the page. */
export type PanelFilters = Pick<HomeFilters, 'area' | 'min' | 'max' | 'sort'>;

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'home.sortNewest',
  price_asc: 'home.sortPriceAsc',
  price_desc: 'home.sortPriceDesc',
};

type HomeFiltersSheetProps = {
  visible: boolean;
  initial: PanelFilters;
  onApply: (filters: PanelFilters) => void;
  onClose: () => void;
};

const ALL_AREAS = 'all';

/**
 * Area, price range and sort, edited as a draft and applied together. Opens as
 * a bottom sheet on phones and a centered dialog on wide screens.
 */
export function HomeFiltersSheet({ visible, initial, onApply, onClose }: HomeFiltersSheetProps) {
  const reduceMotion = useReducedMotion();
  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? 'none' : 'slide'}
      onRequestClose={onClose}
    >
      {/* Mounted per opening, so the draft always starts from the applied filters. */}
      {visible ? <FiltersPanel initial={initial} onApply={onApply} onClose={onClose} /> : null}
    </Modal>
  );
}

function FiltersPanel({ initial, onApply, onClose }: Omit<HomeFiltersSheetProps, 'visible'>) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<PanelFilters>(initial);
  // Without the list (still loading or failed) the applied area stays selectable.
  const { data: areas = [] } = useAreas();
  const areaSlugs = areas.map((area) => area.slug);
  if (draft.area && !areaSlugs.includes(draft.area)) areaSlugs.push(draft.area);
  const rangeError = priceRangeError(draft.min, draft.max);

  return (
    <View style={styles.backdropWrap}>
      <Pressable
        style={[StyleSheet.absoluteFill, styles.backdrop, { backgroundColor: colors.text }]}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={t('common.close')}
      />
      <View
        style={[
          styles.sheet,
          { backgroundColor: colors.background, paddingBottom: insets.bottom + spacing.three },
        ]}
        accessibilityViewIsModal
      >
        <View style={styles.header}>
          <ThemedText variant="h3" accessibilityRole="header">
            {t('home.filters')}
          </ThemedText>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            style={styles.close}
          >
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View style={styles.group}>
            <ThemedText variant="label">{t('home.sort')}</ThemedText>
            <ThemedSelect
              value={draft.sort}
              onChange={(sort) => setDraft((prev) => ({ ...prev, sort: sort as SortOption }))}
              accessibilityLabel={t('home.sort')}
              options={(Object.keys(SORT_LABELS) as SortOption[]).map((sort) => ({
                value: sort,
                label: t(SORT_LABELS[sort]),
              }))}
            />
          </View>

          <View style={styles.group}>
            <ThemedText variant="label">{t('home.area')}</ThemedText>
            <ThemedSelect
              value={draft.area ?? ALL_AREAS}
              onChange={(area) =>
                setDraft((prev) => ({ ...prev, area: area === ALL_AREAS ? null : area }))
              }
              accessibilityLabel={t('home.area')}
              options={[
                { value: ALL_AREAS, label: t('home.allAreas') },
                ...areaSlugs.map((slug) => ({ value: slug, label: areaLabel(t, slug) })),
              ]}
            />
          </View>

          <View style={styles.group}>
            <ThemedText variant="label">{t('home.price')}</ThemedText>
            <View style={styles.priceRow}>
              <View style={styles.priceField}>
                <ThemedTextInput
                  accessibilityLabel={t('home.minPrice')}
                  placeholder={t('home.minPrice')}
                  value={draft.min}
                  onChangeText={(text) =>
                    setDraft((prev) => ({ ...prev, min: nextPriceInput(prev.min, text) }))
                  }
                  keyboardType="decimal-pad"
                />
              </View>
              <ThemedText style={styles.dash}>–</ThemedText>
              <View style={styles.priceField}>
                <ThemedTextInput
                  accessibilityLabel={t('home.maxPrice')}
                  placeholder={t('home.maxPrice')}
                  value={draft.max}
                  onChangeText={(text) =>
                    setDraft((prev) => ({ ...prev, max: nextPriceInput(prev.max, text) }))
                  }
                  keyboardType="decimal-pad"
                />
              </View>
            </View>
            {rangeError ? (
              <ThemedText variant="bodySmall" style={{ color: colors.error }}>
                {t(rangeError)}
              </ThemedText>
            ) : null}
          </View>
        </ScrollView>

        <View style={[styles.footer, { borderTopColor: colors.border }]}>
          <View style={styles.footerButton}>
            <ThemedButton
              title={t('home.clearFilters')}
              onPress={() => setDraft({ area: null, min: '', max: '', sort: 'newest' })}
              variant="outline"
              fullWidth
            />
          </View>
          <View style={styles.footerButton}>
            <ThemedButton
              title={t('home.applyFilters')}
              onPress={() => onApply(draft)}
              disabled={rangeError !== null}
              fullWidth
            />
          </View>
        </View>
      </View>
    </View>
  );
}

const SHEET_MAX_WIDTH = 560;

const styles = StyleSheet.create({
  backdropWrap: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  backdrop: { opacity: 0.4 },
  sheet: {
    width: '100%',
    maxWidth: SHEET_MAX_WIDTH,
    maxHeight: '90%',
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingTop: spacing.three,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: spacing.four,
    paddingRight: spacing.two,
  },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  body: { padding: spacing.four, gap: spacing.four },
  group: { gap: spacing.two },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.two },
  priceField: { flex: 1 },
  dash: { paddingHorizontal: spacing.one },
  footer: {
    flexDirection: 'row',
    gap: spacing.two,
    paddingHorizontal: spacing.four,
    paddingTop: spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerButton: { flex: 1 },
});
