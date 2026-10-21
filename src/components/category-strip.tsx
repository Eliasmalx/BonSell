import { useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CategoryScrollArrow } from '@/components/category-scroll-arrow';
import { CATEGORY_TILE_WIDTH, CategoryTile } from '@/components/category-tile';
import { ThemedText } from '@/components/themed-text';
import { useCategories } from '@/hooks/use-categories';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { spacing, useTheme } from '@/theme/tokens';

/** Listing counts below this value are not shown on the tiles. */
export const CATEGORY_COUNT_MIN_VISIBLE = 5;

const MIN_GAP = spacing.two;
const MAX_GAP = spacing.four;
const EDGE_PADDING = spacing.two;
// Fraction of the next tile left visible at the edge to hint that the row scrolls.
const PEEK_FRACTION = 0.4;

/**
 * Gap between tiles so the viewport always ends on a partially visible tile.
 */
export function computeTileGap(viewportWidth: number): number {
  const available = viewportWidth - EDGE_PADDING;
  if (available <= CATEGORY_TILE_WIDTH) return MIN_GAP;
  const fullTiles = Math.max(
    1,
    Math.floor(available / (CATEGORY_TILE_WIDTH + MIN_GAP) - PEEK_FRACTION),
  );
  const gap = available / (fullTiles + PEEK_FRACTION) - CATEGORY_TILE_WIDTH;
  return Math.min(MAX_GAP, Math.max(MIN_GAP, Math.round(gap)));
}

type CategoryStripProps = {
  selectedSlug: string | null;
  onSelect: (slug: string | null) => void;
  /** Optional active listing count per category slug. */
  counts?: Record<string, number>;
};

export function CategoryStrip({ selectedSlug, onSelect, counts }: CategoryStripProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { mode } = useResponsiveLayout();
  const { data: categories, isPending, isError, refetch } = useCategories();
  const scrollRef = useRef<ScrollView>(null);
  const [offset, setOffset] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);

  if (isPending) {
    return (
      <View style={styles.status}>
        <ActivityIndicator color={colors.primary} accessibilityLabel={t('common.loading')} />
      </View>
    );
  }

  if (isError || !categories) {
    return (
      <View style={[styles.status, styles.errorRow]}>
        <ThemedText variant="muted">{t('home.categoriesError')}</ThemedText>
        <Pressable
          onPress={() => void refetch()}
          accessibilityRole="button"
          accessibilityLabel={t('home.retry')}
          style={styles.retry}
        >
          <ThemedText variant="label" style={{ color: colors.primary }}>
            {t('home.retry')}
          </ThemedText>
        </Pressable>
      </View>
    );
  }

  const tiles = categories.map((category) => {
    const label = t(`categories.${category.slug}`, { defaultValue: category.slug });
    const count = counts?.[category.slug];
    const caption =
      count !== undefined && count >= CATEGORY_COUNT_MIN_VISIBLE
        ? t('home.categoryCount', { count })
        : undefined;
    const selected = selectedSlug === category.slug;

    return (
      <CategoryTile
        key={category.id}
        label={label}
        icon={category.icon}
        selected={selected}
        caption={caption}
        accessibilityLabel={caption ? `${label}, ${caption}` : label}
        onPress={() => onSelect(selected ? null : category.slug)}
      />
    );
  });

  if (mode === 'desktop') {
    return (
      <View style={styles.wrapGrid} accessibilityLabel={t('home.categories')}>
        {tiles}
      </View>
    );
  }

  const gap = computeTileGap(viewportWidth);
  const step = CATEGORY_TILE_WIDTH + gap;
  const showArrows = Platform.OS === 'web' || mode === 'tablet';
  const canScrollPrevious = offset > 2;
  const canScrollNext = offset + viewportWidth < contentWidth - 2;
  const pageDistance = Math.max(step, Math.floor((viewportWidth * 0.8) / step) * step);
  const scrollBy = (distance: number) => {
    scrollRef.current?.scrollTo({ x: Math.max(0, offset + distance), animated: true });
  };

  return (
    <View style={styles.wrapper}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.row, { gap }]}
        accessibilityLabel={t('home.categories')}
        decelerationRate="fast"
        snapToInterval={step}
        snapToAlignment="start"
        scrollEventThrottle={16}
        onLayout={(event) => setViewportWidth(event.nativeEvent.layout.width)}
        onContentSizeChange={(width) => setContentWidth(width)}
        onScroll={(event) => setOffset(event.nativeEvent.contentOffset.x)}
      >
        {tiles}
      </ScrollView>
      {showArrows && canScrollPrevious ? (
        <View style={[styles.arrow, styles.arrowPrevious]}>
          <CategoryScrollArrow
            direction="previous"
            label={t('common.previous')}
            onPress={() => scrollBy(-pageDistance)}
          />
        </View>
      ) : null}
      {showArrows && canScrollNext ? (
        <View style={[styles.arrow, styles.arrowNext]}>
          <CategoryScrollArrow
            direction="next"
            label={t('common.next')}
            onPress={() => scrollBy(pageDistance)}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'relative', justifyContent: 'center' },
  row: {
    alignItems: 'flex-start',
    paddingHorizontal: EDGE_PADDING,
    paddingVertical: spacing.one,
  },
  wrapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.three,
    rowGap: spacing.three,
    paddingHorizontal: EDGE_PADDING,
    paddingVertical: spacing.one,
  },
  // Vertically centred on the 56px icon square (row padding + (56 - 44) / 2).
  arrow: { position: 'absolute', top: spacing.one + 6, zIndex: 1 },
  arrowPrevious: { left: 0 },
  arrowNext: { right: 0 },
  status: { minHeight: 88, justifyContent: 'center', paddingHorizontal: EDGE_PADDING },
  errorRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.two },
  retry: { minHeight: 44, minWidth: 44, justifyContent: 'center' },
});
