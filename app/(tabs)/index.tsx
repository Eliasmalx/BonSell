import { FlashList } from '@shopify/flash-list';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Keyboard, RefreshControl, StyleSheet, View } from 'react-native';

import { CategoryStrip } from '@/components/category-strip';
import { FloatingNotice } from '@/components/floating-notice';
import { HomeFiltersSheet, type PanelFilters } from '@/components/home-filters-sheet';
import { ListingCard } from '@/components/listing-card';
import { Screen } from '@/components/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { ThemedText } from '@/components/themed-text';
import { HomeFilterBar } from '@/features/home-feed/components/home-filter-bar';
import { HomeSearchHero } from '@/features/home-feed/components/home-search-hero';
import { useHomeFilters } from '@/features/home-feed/hooks/use-home-filters';
import { useHomeListings } from '@/features/home-feed/hooks/use-home-listings';
import { areaLabel } from '@/hooks/use-areas';
import { getCategoryIcon } from '@/hooks/use-categories';
import { useFavoriteIds } from '@/hooks/use-favorite-ids';
import { useFormatDate } from '@/hooks/use-format-date';
import { useFormatPrice } from '@/hooks/use-format-price';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { getHomeGrid } from '@/lib/home-grid';
import { hasAnyFilter, panelFilterCount } from '@/lib/listing-search';
import { signInHref } from '@/lib/return-to';
import { spacing, useTheme } from '@/theme/tokens';

type HomeCard = ReturnType<typeof useHomeListings>['listings'][number];

export default function HomeScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const formatPrice = useFormatPrice();
  const formatDate = useFormatDate();
  const { width, mode, horizontalPadding, maxContentWidth } = useResponsiveLayout();
  const grid = getHomeGrid(width, mode, horizontalPadding, maxContentWidth);
  // Each cell pads half the gap on both sides, so gaps between cards are uniform.
  const halfGap = grid.gap / 2;
  const [filtersOpen, setFiltersOpen] = useState(false);

  const search = useHomeFilters();
  const { filters } = search;
  const feed = useHomeListings(filters, search.filtersKey);
  const favorites = useFavoriteIds();
  // Favorites may have changed on the listing screen.
  const { refresh: refreshFavorites } = favorites;
  useFocusEffect(
    useCallback(() => {
      void refreshFavorites();
    }, [refreshFavorites]),
  );

  const panelInitial = useMemo<PanelFilters>(
    () => ({ area: filters.area, min: filters.min, max: filters.max, sort: filters.sort }),
    [filters],
  );

  const toggleFavorite = (listingId: string) =>
    favorites.signedIn ? void favorites.toggle(listingId) : router.push(signInHref('/'));

  const renderItem = ({ item }: { item: HomeCard }) => {
    const price = formatPrice(item.priceCents);
    const isFavorite = favorites.ids.has(item.id);
    return (
      <View style={{ paddingHorizontal: halfGap, paddingBottom: grid.gap }}>
        <ListingCard
          title={item.title}
          priceLabel={price}
          categoryLabel={item.categorySlug ? t(`categories.${item.categorySlug}`) : undefined}
          categoryIcon={getCategoryIcon(item.categorySlug)}
          areaLabel={item.areaSlug ? areaLabel(t, item.areaSlug) : undefined}
          dateLabel={formatDate(item.createdAt)}
          imageUrl={item.coverUrl}
          onPress={() => router.push(`/listing/${item.id}`)}
          accessibilityLabel={t('listing.cardLabel', { title: item.title, price })}
          isFavorite={isFavorite}
          onToggleFavorite={() => toggleFavorite(item.id)}
          favoriteLabel={isFavorite ? t('listing.unfavorite') : t('listing.favorite')}
        />
      </View>
    );
  };

  // A stable element (not an inline component) so the search field keeps focus while typing.
  const header = (
    <View style={{ paddingHorizontal: halfGap }}>
      <HomeSearchHero
        query={search.draftQuery}
        onChangeQuery={search.setDraftQuery}
        onSubmit={() => {
          Keyboard.dismiss();
          search.submitSearch();
        }}
        onClear={search.clearSearch}
      />
      <ThemedText variant="subtitle" style={styles.sectionTitle}>
        {t('home.categories')}
      </ThemedText>
      <CategoryStrip
        selectedSlug={filters.category}
        onSelect={(slug) => search.apply({ ...filters, category: slug })}
      />
      <HomeFilterBar
        panelCount={panelFilterCount(filters)}
        chips={search.chips}
        onOpenPanel={() => setFiltersOpen(true)}
        onClearFilters={search.clearFilters}
      />
      <View style={styles.headerSpacer} />
    </View>
  );

  const emptyState = (
    <View style={{ paddingHorizontal: halfGap }}>
      {feed.loading ? (
        <LoadingState message={t('common.loading')} />
      ) : feed.failed ? (
        <ErrorState
          title={t('home.fetchError')}
          actionLabel={t('home.retry')}
          onAction={feed.retry}
        />
      ) : hasAnyFilter(filters) ? (
        <EmptyState
          title={t('home.emptyFilteredTitle')}
          description={t('home.emptyFilteredDescription')}
          actionLabel={t('home.clearFilters')}
          onAction={search.clearAll}
        />
      ) : (
        <EmptyState title={t('home.empty.title')} description={t('home.empty.description')} />
      )}
    </View>
  );

  return (
    <Screen fullBleed>
      {/* The whole page scrolls: hero, search and categories are the list header. */}
      <FlashList
        // A different column count needs a fresh layout.
        key={grid.columns}
        data={feed.listings}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        extraData={favorites.ids}
        numColumns={grid.columns}
        ListHeaderComponent={header}
        ListEmptyComponent={emptyState}
        ListFooterComponent={
          feed.loadingMore ? (
            <ActivityIndicator
              color={colors.primary}
              style={styles.footerSpinner}
              accessibilityLabel={t('common.loading')}
            />
          ) : null
        }
        contentContainerStyle={{
          paddingHorizontal: grid.sidePadding - halfGap,
          paddingTop: spacing.three,
          paddingBottom: spacing.five,
        }}
        keyboardShouldPersistTaps="handled"
        onEndReached={feed.loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl refreshing={feed.refreshing} onRefresh={() => void feed.refresh()} />
        }
      />
      <HomeFiltersSheet
        visible={filtersOpen}
        initial={panelInitial}
        onClose={() => setFiltersOpen(false)}
        onApply={(panel) => {
          setFiltersOpen(false);
          search.apply({ ...filters, ...panel });
        }}
      />
      <FloatingNotice message={favorites.toggleFailed ? t('favorites.toggleError') : null} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { marginTop: spacing.four, marginBottom: spacing.two },
  headerSpacer: { height: spacing.three },
  footerSpinner: { paddingVertical: spacing.four },
});
