import { Ionicons } from '@expo/vector-icons';
import { FlashList } from '@shopify/flash-list';
import type { SupabaseClient } from '@supabase/supabase-js';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';

import { FocusPressable } from '@/components/focus-pressable';
import { FloatingNotice } from '@/components/floating-notice';
import { CategoryStrip } from '@/components/category-strip';
import { HomeFiltersSheet, type PanelFilters } from '@/components/home-filters-sheet';
import { ListingCard } from '@/components/listing-card';
import { Screen } from '@/components/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { areas } from '@/constants/areas';
import { getCategoryIcon } from '@/hooks/use-categories';
import { useFavoriteIds } from '@/hooks/use-favorite-ids';
import { useFormatPrice } from '@/hooks/use-format-price';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { getHomeGrid } from '@/lib/home-grid';
import { signInHref } from '@/lib/return-to';
import { coverImagePath } from '@/lib/listing-images';
import {
  emptyHomeFilters,
  hasAnyFilter,
  panelFilterCount,
  parseHomeParams,
  toHomeParams,
  toPrefixTsQuery,
  type HomeFilters,
  type SortOption,
} from '@/lib/listing-search';
import { parsePriceToCents } from '@/lib/price';
import { useSupabase } from '@/lib/supabase';
import { radius, spacing, useTheme } from '@/theme/tokens';
import { reportError } from '@/lib/monitoring';
import { useFormatDate } from '@/hooks/use-format-date';

const PAGE_SIZE = 20;

type ListingRow = {
  id: string;
  title: string;
  price_cents: number;
  created_at: string;
  categories: { slug: string } | null;
  areas: { slug: string } | null;
  listing_images: { storage_path: string; thumb_path: string | null; sort_order: number }[] | null;
};

type HomeListing = {
  id: string;
  title: string;
  priceCents: number;
  createdAt: string;
  categorySlug?: string;
  areaSlug?: string;
  coverUrl: string | null;
};

const SORT_CHIP_LABELS: Record<Exclude<SortOption, 'newest'>, string> = {
  price_asc: 'home.sortPriceAsc',
  price_desc: 'home.sortPriceDesc',
};

/** One page of active listings matching the search and filters. */
function buildListingsQuery(supabase: SupabaseClient, filters: HomeFilters, pageNum: number) {
  let query = supabase
    .from('listings')
    .select(
      `id, title, price_cents, created_at,
       ${filters.category ? 'categories!inner (slug)' : 'categories (slug)'},
       areas (slug),
       listing_images (storage_path, thumb_path, sort_order)`,
    )
    .eq('status', 'active');

  const tsQuery = toPrefixTsQuery(filters.q);
  if (tsQuery) query = query.textSearch('search_vector', tsQuery, { config: 'simple' });
  if (filters.category) query = query.eq('categories.slug', filters.category);
  const areaId = areas.find((area) => area.slug === filters.area)?.id;
  if (areaId) query = query.eq('area_id', areaId);
  const minCents = parsePriceToCents(filters.min);
  const maxCents = parsePriceToCents(filters.max);
  if (minCents !== null) query = query.gte('price_cents', minCents);
  if (maxCents !== null) query = query.lte('price_cents', maxCents);

  if (filters.sort !== 'newest') {
    query = query.order('price_cents', { ascending: filters.sort === 'price_asc' });
  }
  // Newest first, also as the tie-breaker for equal prices (stable pages).
  return query
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(pageNum * PAGE_SIZE, (pageNum + 1) * PAGE_SIZE - 1);
}

export default function HomeScreen() {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const { colors } = useTheme();
  const formatPrice = useFormatPrice();
  const { width, mode, isMobile, horizontalPadding, maxContentWidth } = useResponsiveLayout();
  const grid = getHomeGrid(width, mode, horizontalPadding, maxContentWidth);
  // Each cell pads half the gap on both sides, so gaps between cards are uniform.
  const halfGap = grid.gap / 2;
  const {
    ids: favoriteIds,
    refresh: refreshFavorites,
    toggle: toggleFavorite,
    toggleFailed: favoriteToggleFailed,
    signedIn,
  } = useFavoriteIds();

  // Search and filters live in the URL (see listing-search.ts), so the browser
  // back button works and searches can be shared.
  const params = useLocalSearchParams();
  const filtersKey = JSON.stringify(toHomeParams(parseHomeParams(params)));
  // eslint-disable-next-line react-hooks/exhaustive-deps -- recomputed only when the filters change
  const filters = useMemo(() => parseHomeParams(params), [filtersKey]);

  // Results are tagged with the filters they were loaded for: while they do not
  // match the current filters, the list is loading.
  const [result, setResult] = useState<{
    key: string;
    items: HomeListing[];
    page: number;
    hasMore: boolean;
    error: boolean;
  } | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  // Only the latest request may update the list (filters can change mid-flight).
  const requestId = useRef(0);
  const loading = result?.key !== filtersKey;
  const listings = !loading && result ? result.items : [];
  const error = !loading && Boolean(result?.error);

  // The search field follows the URL (e.g. browser back to an earlier search).
  const [draftQuery, setDraftQuery] = useState(filters.q);
  const [syncedQuery, setSyncedQuery] = useState(filters.q);
  if (syncedQuery !== filters.q) {
    setSyncedQuery(filters.q);
    setDraftQuery(filters.q);
  }

  // State is only set after the request returns; callers flag refreshing or
  // loading-more themselves.
  const fetchPage = useCallback(
    async (pageNum: number) => {
      if (!supabase) return;
      const id = pageNum === 0 ? ++requestId.current : requestId.current;

      try {
        const { data, error: fetchError } = await buildListingsQuery(supabase, filters, pageNum);
        if (fetchError) throw fetchError;
        if (id !== requestId.current) return;

        const rows = (data ?? []) as unknown as ListingRow[];
        const items = rows.map((row) => {
          const cover = coverImagePath(row.listing_images);
          return {
            id: String(row.id),
            title: row.title,
            priceCents: row.price_cents,
            createdAt: row.created_at,
            categorySlug: row.categories?.slug,
            areaSlug: row.areas?.slug,
            coverUrl: cover
              ? supabase.storage.from('listing-images').getPublicUrl(cover).data.publicUrl
              : null,
          };
        });
        const hasMore = items.length === PAGE_SIZE;
        setResult((prev) => {
          if (pageNum === 0 || !prev) {
            return { key: filtersKey, items, page: pageNum, hasMore, error: false };
          }
          // A listing can shift pages between requests; never show it twice.
          const seen = new Set(prev.items.map((item) => item.id));
          return {
            ...prev,
            items: [...prev.items, ...items.filter((item) => !seen.has(item.id))],
            page: pageNum,
            hasMore,
          };
        });
      } catch (err) {
        if (id !== requestId.current) return;
        reportError('Fetch listings', err);
        // A failed next page keeps what is shown; a failed first page shows the error.
        if (pageNum === 0) {
          setResult({ key: filtersKey, items: [], page: 0, hasMore: false, error: true });
        }
      } finally {
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [supabase, filters, filtersKey],
  );

  // Load when the search or filters change, not on every visit: coming back
  // from a listing keeps the list and the scroll position.
  useEffect(() => {
    const load = async () => {
      await fetchPage(0);
    };
    void load();
  }, [fetchPage]);

  // Favorites may have changed on the listing screen.
  useFocusEffect(
    useCallback(() => {
      void refreshFavorites();
    }, [refreshFavorites]),
  );

  const panelInitial = useMemo<PanelFilters>(
    () => ({ area: filters.area, min: filters.min, max: filters.max, sort: filters.sort }),
    [filters],
  );

  if (!supabase) {
    return null;
  }

  const applyFilters = (next: HomeFilters) => {
    router.push({ pathname: '/', params: toHomeParams(next) });
  };

  const handleSearchSubmit = () => {
    Keyboard.dismiss();
    applyFilters({ ...filters, q: draftQuery });
  };

  const clearSearch = () => {
    setDraftQuery('');
    if (filters.q) applyFilters({ ...filters, q: '' });
  };

  const loadMore = () => {
    if (loading || loadingMore || error || !result?.hasMore) return;
    setLoadingMore(true);
    void fetchPage(result.page + 1);
  };

  const filtered = hasAnyFilter(filters);
  const filterCount = panelFilterCount(filters);

  const handleToggleFavorite = (listingId: string) => {
    if (!signedIn) {
      router.push(signInHref('/') as any);
      return;
    }
    void toggleFavorite(listingId);
  };

  const priceChipLabel = () => {
    const min = parsePriceToCents(filters.min);
    const max = parsePriceToCents(filters.max);
    if (min !== null && max !== null) {
      return t('home.priceRange', { min: formatPrice(min), max: formatPrice(max) });
    }
    if (min !== null) return t('home.priceFrom', { price: formatPrice(min) });
    if (max !== null) return t('home.priceUpTo', { price: formatPrice(max) });
    return null;
  };

  // Active filters as removable chips, in the order they narrow the results.
  const chips: { key: string; label: string; onRemove: () => void }[] = [];
  if (filters.category) {
    chips.push({
      key: 'category',
      label: t(`categories.${filters.category}`, { defaultValue: filters.category }),
      onRemove: () => applyFilters({ ...filters, category: null }),
    });
  }
  if (filters.area) {
    chips.push({
      key: 'area',
      label: areas.find((area) => area.slug === filters.area)?.label ?? filters.area,
      onRemove: () => applyFilters({ ...filters, area: null }),
    });
  }
  const priceLabel = priceChipLabel();
  if (priceLabel) {
    chips.push({
      key: 'price',
      label: priceLabel,
      onRemove: () => applyFilters({ ...filters, min: '', max: '' }),
    });
  }
  if (filters.sort !== 'newest') {
    chips.push({
      key: 'sort',
      label: t(SORT_CHIP_LABELS[filters.sort]),
      onRemove: () => applyFilters({ ...filters, sort: 'newest' }),
    });
  }

  const renderItem = ({ item }: { item: HomeListing }) => {
    const itemPrice = formatPrice(item.priceCents);
    return (
      <View style={{ paddingHorizontal: halfGap, paddingBottom: grid.gap }}>
        <ListingCard
          title={item.title}
          priceLabel={itemPrice}
          categoryLabel={item.categorySlug ? t(`categories.${item.categorySlug}`) : undefined}
          categoryIcon={getCategoryIcon(item.categorySlug)}
          areaLabel={
            item.areaSlug
              ? (areas.find((area) => area.slug === item.areaSlug)?.label ?? item.areaSlug)
              : undefined
          }
          dateLabel={formatDate(item.createdAt)}
          imageUrl={item.coverUrl}
          onPress={() => router.push(`/listing/${item.id}` as any)}
          accessibilityLabel={t('listing.cardLabel', { title: item.title, price: itemPrice })}
          isFavorite={favoriteIds.has(item.id)}
          onToggleFavorite={() => handleToggleFavorite(item.id)}
          favoriteLabel={favoriteIds.has(item.id) ? t('listing.unfavorite') : t('listing.favorite')}
        />
      </View>
    );
  };

  // A stable element (not an inline component) so the search field keeps focus while typing.
  const header = (
    <View style={{ paddingHorizontal: halfGap }}>
      <View style={[styles.hero, !isMobile && styles.heroRow]}>
        <ThemedText
          variant={mode === 'desktop' ? 'display' : mode === 'tablet' ? 'h1' : 'h2'}
          style={!isMobile && styles.taglineRow}
        >
          {t('brand.tagline')}
        </ThemedText>
        <View style={[styles.searchBar, !isMobile && styles.searchBarRow]}>
          <ThemedTextInput
            placeholder={t('home.searchPlaceholder')}
            value={draftQuery}
            onChangeText={setDraftQuery}
            onSubmitEditing={handleSearchSubmit}
            returnKeyType="search"
            accessibilityLabel={t('home.searchPlaceholder')}
            style={styles.searchInput}
          />
          {draftQuery ? (
            <Pressable
              onPress={clearSearch}
              style={styles.clearSearchButton}
              accessibilityRole="button"
              accessibilityLabel={t('home.clearSearch')}
            >
              <Ionicons name="close-circle" size={22} color={colors.textSecondary} />
            </Pressable>
          ) : null}
          <Pressable
            onPress={handleSearchSubmit}
            style={({ pressed }) => [
              styles.searchBtn,
              { backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 },
            ]}
            accessibilityRole="button"
            accessibilityLabel={t('home.search')}
          >
            <Ionicons name="search-outline" size={22} color={colors.primaryContrast} />
          </Pressable>
        </View>
      </View>

      <ThemedText variant="subtitle" style={styles.sectionTitle}>
        {t('home.categories')}
      </ThemedText>
      <CategoryStrip
        selectedSlug={filters.category}
        onSelect={(slug) => applyFilters({ ...filters, category: slug })}
      />

      <View style={styles.filtersRow}>
        <FocusPressable
          onPress={() => setFiltersOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={
            filterCount > 0 ? t('home.filtersWithCount', { count: filterCount }) : t('home.filters')
          }
          style={({ pressed }) => [
            styles.filtersButton,
            {
              borderColor: colors.primary,
              backgroundColor: filterCount > 0 ? colors.primarySoft : 'transparent',
            },
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="options-outline" size={18} color={colors.primary} />
          <ThemedText
            variant="label"
            style={{ color: filterCount > 0 ? colors.onPrimarySoft : colors.primary }}
          >
            {t('home.filters')}
          </ThemedText>
          {filterCount > 0 ? (
            <View style={[styles.countBadge, { backgroundColor: colors.primary }]}>
              <ThemedText variant="caption" style={{ color: colors.primaryContrast }}>
                {filterCount}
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
            onPress={() => applyFilters({ ...emptyHomeFilters, q: filters.q })}
            accessibilityRole="button"
            style={({ pressed }) => [styles.clearAll, pressed && styles.pressed]}
          >
            <ThemedText variant="label" style={{ color: colors.primary }}>
              {t('home.clearFilters')}
            </ThemedText>
          </FocusPressable>
        ) : null}
      </View>
      <View style={styles.headerSpacer} />
    </View>
  );

  const emptyState = (
    <View style={{ paddingHorizontal: halfGap }}>
      {loading ? (
        <LoadingState message={t('common.loading')} />
      ) : error ? (
        <ErrorState
          title={t('home.fetchError')}
          actionLabel={t('home.retry')}
          onAction={() => {
            // Back to the loading state, then try again.
            setResult(null);
            void fetchPage(0);
          }}
        />
      ) : filtered ? (
        <EmptyState
          title={t('home.emptyFilteredTitle')}
          description={t('home.emptyFilteredDescription')}
          actionLabel={t('home.clearFilters')}
          onAction={() => applyFilters(emptyHomeFilters)}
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
        data={loading || error ? [] : listings}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        extraData={favoriteIds}
        numColumns={grid.columns}
        ListHeaderComponent={header}
        ListEmptyComponent={emptyState}
        ListFooterComponent={
          loadingMore ? (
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
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void fetchPage(0);
            }}
          />
        }
      />
      <HomeFiltersSheet
        visible={filtersOpen}
        initial={panelInitial}
        onClose={() => setFiltersOpen(false)}
        onApply={(panel) => {
          setFiltersOpen(false);
          applyFilters({ ...filters, ...panel });
        }}
      />
      <FloatingNotice message={favoriteToggleFailed ? t('favorites.toggleError') : null} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: spacing.three,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.four,
  },
  taglineRow: {
    flex: 1,
    minWidth: 0,
  },
  sectionTitle: {
    marginTop: spacing.four,
    marginBottom: spacing.two,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.two,
  },
  // Shorter search next to the tagline on tablet and desktop.
  searchBarRow: {
    flexBasis: 440,
    flexShrink: 1,
    minWidth: 280,
  },
  searchInput: {
    flex: 1,
  },
  clearSearchButton: {
    width: 44,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBtn: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filtersRow: {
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
  clearAll: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.two,
  },
  pressed: { opacity: 0.8 },
  headerSpacer: {
    height: spacing.three,
  },
  footerSpinner: {
    paddingVertical: spacing.four,
  },
});
