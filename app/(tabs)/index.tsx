import { useTranslation } from 'react-i18next';
import { StyleSheet, Pressable, RefreshControl, Keyboard, View } from 'react-native';
import { useState, useCallback } from 'react';
import { FlashList } from '@shopify/flash-list';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ListingCard } from '@/components/listing-card';
import { ThemedTextInput } from '@/components/themed-text-input';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { Spacing, Radius, Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSupabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { CategoryStrip } from '@/components/category-strip';
import { areas } from '@/constants/areas';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { getCategoryIcon } from '@/hooks/use-categories';
import { useFavoriteIds } from '@/hooks/use-favorite-ids';
import { getHomeGrid } from '@/lib/home-grid';
import { parsePriceToCents } from '@/lib/price';
import { useFormatPrice } from '@/hooks/use-format-price';

export default function HomeScreen() {
  const supabase = useSupabase();
  const { t, i18n } = useTranslation();
  const formatPrice = useFormatPrice();
  const { width, mode, isMobile, horizontalPadding, maxContentWidth } = useResponsiveLayout();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);
  const [draftQuery, setDraftQuery] = useState('');
  // The selected category lives in the URL (?category=<slug>) so the browser back button works.
  const { category: categoryParam } = useLocalSearchParams<{ category?: string }>();
  const categorySlug = typeof categoryParam === 'string' && categoryParam ? categoryParam : null;
  const grid = getHomeGrid(width, mode, horizontalPadding, maxContentWidth);
  // Each cell pads half the gap on both sides, so gaps between cards are uniform.
  const halfGap = grid.gap / 2;
  const {
    ids: favoriteIds,
    refresh: refreshFavorites,
    toggle: toggleFavorite,
    signedIn,
  } = useFavoriteIds();

  const [filters, setFilters] = useState({
    query: '',
    areaId: null as string | null,
    minPrice: '',
    maxPrice: '',
  });

  const fetchListings = useCallback(async (pageNum = 0, append = false, isRefresh = false) => {
    if (!supabase) return;
    if (pageNum === 0 && !isRefresh) setLoading(true);
    if (pageNum > 0) setLoadingMore(true);
    if (isRefresh) setRefreshing(true);
    if (pageNum === 0) setError(null);

    try {
      let query = supabase
        .from('listings')
        .select(`
          id,
          title,
          price_cents,
          status,
          created_at,
          ${categorySlug ? 'categories!inner (slug)' : 'categories (slug)'},
          areas (slug),
          listing_images (storage_path)
        `)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .range(pageNum * 20, (pageNum + 1) * 20 - 1);

      if (filters.query.trim()) {
        query = query.textSearch('title,description', filters.query.trim());
      }
      if (categorySlug) {
        query = query.eq('categories.slug', categorySlug);
      }
      if (filters.areaId) {
        query = query.eq('area_id', parseInt(filters.areaId, 10));
      }
      // Price filters are typed in dollars, like the publish form.
      const minPriceCents = parsePriceToCents(filters.minPrice);
      const maxPriceCents = parsePriceToCents(filters.maxPrice);
      if (minPriceCents !== null) {
        query = query.gte('price_cents', minPriceCents);
      }
      if (maxPriceCents !== null) {
        query = query.lte('price_cents', maxPriceCents);
      }

      const { data, error } = await query;

      if (error) throw error;

      const listingsWithImages = await Promise.all(
        (data || []).map(async (listing) => {
          const imageUrls = await Promise.all(
            (listing.listing_images || []).map(async (img) => {
              const { data } = supabase.storage
                .from('listing-images')
                .getPublicUrl(img.storage_path);
              return data.publicUrl;
            })
          );
          return { ...listing, images: imageUrls };
        })
      );

      if (append) {
        setListings((prev) => [...prev, ...listingsWithImages]);
      } else {
        setListings(listingsWithImages);
      }
      setHasMore(listingsWithImages.length === 20);
      setPage(pageNum);
    } catch (err) {
      console.error('Fetch listings error:', err);
      if (pageNum === 0) setError(t('home.fetchError'));
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
    }
  }, [categorySlug, filters, supabase, t]);

  useFocusEffect(
    useCallback(() => {
      if (!supabase) return;

      void fetchListings(0, false);
      // Favorites may have changed on the listing detail screen.
      void refreshFavorites();
    }, [fetchListings, refreshFavorites, supabase]),
  );

  if (!supabase) {
    return null;
  }

  const handleSearchSubmit = () => {
    Keyboard.dismiss();
    setFilters((prev) => ({ ...prev, query: draftQuery.trim() }));
  };

  const clearSearch = () => {
    setDraftQuery('');
    setFilters((prev) => ({ ...prev, query: '' }));
  };

  const selectCategory = (slug: string | null) => {
    router.push(slug ? { pathname: '/', params: { category: slug } } : { pathname: '/', params: {} });
  };

  const loadMore = () => {
    if (!loadingMore && hasMore) {
      fetchListings(page + 1, true);
    }
  };

  const onRefresh = () => {
    fetchListings(0, false, true);
  };

  const hasActiveFilters = Boolean(
    filters.query || categorySlug || filters.areaId || filters.minPrice || filters.maxPrice,
  );
  const emptyTitle = hasActiveFilters ? t('home.emptyFilteredTitle') : t('home.empty.title');
  const emptyDescription = hasActiveFilters
    ? t('home.emptyFilteredDescription')
    : t('home.empty.description');

  const formatDate = (date: string) =>
    new Intl.DateTimeFormat(i18n.resolvedLanguage || 'en', {
      month: 'short',
      day: 'numeric',
    }).format(new Date(date));

  const handleToggleFavorite = (listingId: string) => {
    if (!signedIn) {
      router.push('/(auth)/signin' as any);
      return;
    }
    void toggleFavorite(listingId);
  };

  const renderItem = ({ item }: { item: any }) => {
    const itemCategorySlug = item.categories ? String(item.categories.slug) : undefined;
    const areaSlug = item.areas ? String(item.areas.slug) : undefined;
    const priceLabel = formatPrice(item.price_cents);
    const listingId = String(item.id);

    return (
      <View style={{ paddingHorizontal: halfGap, paddingBottom: grid.gap }}>
        <ListingCard
          title={item.title}
          priceLabel={priceLabel}
          categoryLabel={itemCategorySlug ? t(`categories.${itemCategorySlug}`) : undefined}
          categoryIcon={getCategoryIcon(itemCategorySlug)}
          areaLabel={areaSlug ? areas.find((area) => area.slug === areaSlug)?.label || areaSlug : undefined}
          dateLabel={formatDate(item.created_at)}
          imageUrl={item.images?.[0]}
          onPress={() => router.push(`/listing/${listingId}` as any)}
          accessibilityLabel={`${item.title}, ${priceLabel}`}
          isFavorite={favoriteIds.has(listingId)}
          onToggleFavorite={() => handleToggleFavorite(listingId)}
          favoriteLabel={t('listing.favorite')}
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
              accessibilityLabel={t('common.close')}
            >
              <Ionicons name="close-circle" size={22} color={theme.textSecondary} />
            </Pressable>
          ) : null}
          <Pressable
            onPress={handleSearchSubmit}
            style={({ pressed }) => [styles.searchBtn, { backgroundColor: theme.primary, opacity: pressed ? 0.8 : 1 }]}
            accessibilityRole="button"
            accessibilityLabel={t('home.search')}
          >
            <Ionicons name="search-outline" size={22} color={theme.primaryContrast} />
          </Pressable>
        </View>
      </View>

      <ThemedText variant="subtitle" style={styles.sectionTitle}>
        {t('home.categories')}
      </ThemedText>
      <CategoryStrip selectedSlug={categorySlug} onSelect={selectCategory} />
      {categorySlug ? (
        <Pressable
          onPress={() => selectCategory(null)}
          style={[styles.activeFilter, { backgroundColor: theme.primarySoft }]}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
        >
          <ThemedText variant="label" style={{ color: theme.primary }}>
            {t(`categories.${categorySlug}`, { defaultValue: categorySlug })}
          </ThemedText>
          <Ionicons name="close-circle" size={18} color={theme.primary} />
        </Pressable>
      ) : null}
      <View style={styles.headerSpacer} />
    </View>
  );

  const emptyState = (
    <View style={{ paddingHorizontal: halfGap }}>
      {loading ? (
        <LoadingState message={t('common.loading')} />
      ) : error ? (
        <ErrorState title={error} actionLabel={t('home.retry')} onAction={() => void fetchListings(0, false)} />
      ) : (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      )}
    </View>
  );

  return (
    <Screen fullBleed>
      {/* The whole page scrolls: hero, search and categories are the list header. */}
      <FlashList
        // A different column count needs a fresh layout.
        key={grid.columns}
        data={loading ? [] : listings}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        extraData={favoriteIds}
        numColumns={grid.columns}
        ListHeaderComponent={header}
        ListEmptyComponent={emptyState}
        contentContainerStyle={{
          paddingHorizontal: grid.sidePadding - halfGap,
          paddingTop: Spacing.three,
          paddingBottom: Spacing.five,
        }}
        keyboardShouldPersistTaps="handled"
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: Spacing.three,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.four,
  },
  taglineRow: {
    flex: 1,
    minWidth: 0,
  },
  sectionTitle: {
    marginTop: Spacing.four,
    marginBottom: Spacing.two,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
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
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeFilter: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    marginTop: Spacing.two,
    paddingHorizontal: Spacing.two,
    minHeight: 36,
    borderRadius: Radius.pill,
  },
  headerSpacer: {
    height: Spacing.three,
  },
});
