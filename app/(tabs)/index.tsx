import { useTranslation } from 'react-i18next';
import { StyleSheet, Pressable, RefreshControl, Keyboard } from 'react-native';
import { useState, useCallback } from 'react';
import { FlashList } from '@shopify/flash-list';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ListingCard } from '@/components/listing-card';
import { ThemedTextInput } from '@/components/themed-text-input';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { Spacing, Radius, Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSupabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { BrandMark } from '@/components/brand-mark';
import { CategoryStrip } from '@/components/category-strip';
import { areas } from '@/constants/areas';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { getCategoryIcon } from '@/hooks/use-categories';

export default function HomeScreen() {
  const supabase = useSupabase();
  const { t, i18n } = useTranslation();
  const { width, mode, horizontalPadding, maxContentWidth, isDesktop } = useResponsiveLayout();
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
  const columns = mode === 'desktop' ? (width >= 1280 ? 4 : 3) : mode === 'tablet' ? 2 : 1;
  const columnGap = mode === 'desktop' ? Spacing.three : Spacing.two;
  const contentWidth = Math.min(width, maxContentWidth) - horizontalPadding * 2;
  const itemWidth = columns > 1 ? (contentWidth - columnGap * columns) / columns : contentWidth;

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
      if (filters.minPrice) {
        query = query.gte('price_cents', parseInt(filters.minPrice, 10));
      }
      if (filters.maxPrice) {
        query = query.lte('price_cents', parseInt(filters.maxPrice, 10));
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
    }, [fetchListings, supabase]),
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

  const formatPrice = (cents: number) => {
    if (cents === 0) return t('listing.free');
    return new Intl.NumberFormat(i18n.resolvedLanguage || 'en', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 2,
    }).format(cents / 100);
  };

  const formatDate = (date: string) =>
    new Intl.DateTimeFormat(i18n.resolvedLanguage || 'en', {
      month: 'short',
      day: 'numeric',
    }).format(new Date(date));

  const renderItem = ({ item }: { item: any }) => {
    const itemCategorySlug = item.categories ? String(item.categories.slug) : undefined;
    const areaSlug = item.areas ? String(item.areas.slug) : undefined;

    return (
      <ListingCard
        title={item.title}
        priceLabel={formatPrice(item.price_cents)}
        categoryLabel={itemCategorySlug ? t(`categories.${itemCategorySlug}`) : undefined}
        categoryIcon={getCategoryIcon(itemCategorySlug)}
        areaLabel={areaSlug ? areas.find((area) => area.slug === areaSlug)?.label || areaSlug : undefined}
        dateLabel={formatDate(item.created_at)}
        imageUrl={item.images?.[0]}
        horizontalMargin={columns > 1 ? columnGap / 2 : 0}
        onPress={() => router.push(`/listing/${item.id}` as any)}
        accessibilityLabel={item.title}
      />
    );
  };

  return (
    <Screen>
      <ThemedView style={styles.container}>
        <ThemedView style={styles.hero}>
          {!isDesktop ? <BrandMark appName={t('common.appName')} /> : null}
          <ThemedText variant="subtitle" style={styles.welcome}>
            {t('home.welcome')}
          </ThemedText>
        </ThemedView>

        {/* Search Bar */}
        <ThemedView style={[styles.searchBar, { backgroundColor: theme.background, borderBottomColor: theme.border }]}>
          <ThemedTextInput
            placeholder={t('home.searchPlaceholder')}
            value={draftQuery}
            onChangeText={setDraftQuery}
            onSubmitEditing={handleSearchSubmit}
            returnKeyType="search"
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
        </ThemedView>

        <ThemedText variant="subtitle" style={styles.sectionTitle}>
          {t('home.categories')}
        </ThemedText>
        <CategoryStrip
          selectedSlug={categorySlug}
          onSelect={selectCategory}
        />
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

        {/* Results */}
        {loading ? (
          <LoadingState message={t('common.loading')} />
        ) : error && listings.length === 0 ? (
          <ErrorState
            title={error}
            actionLabel={t('home.retry')}
            onAction={() => void fetchListings(0, false)}
          />
        ) : listings.length === 0 ? (
          <EmptyState
            title={emptyTitle}
            description={emptyDescription}
          />
        ) : (
          // @ts-ignore
          <FlashList
            data={listings}
            renderItem={renderItem}
            // @ts-ignore
            estimatedItemSize={280}
            numColumns={columns}
            columnWidth={itemWidth}
            onEndReached={loadMore}
            onEndReachedThreshold={0.5}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            ListEmptyComponent={
              <EmptyState
                title={emptyTitle}
                description={emptyDescription}
              />
            }
          />
        )}
      </ThemedView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  hero: {
    paddingBottom: Spacing.two,
    gap: Spacing.one,
  },
  welcome: {
    maxWidth: 320,
  },
  sectionTitle: {
    marginTop: Spacing.three,
    marginBottom: Spacing.two,
  },
  searchBar: {
    flexDirection: 'row',
    gap: 8,
    padding: 16,
    borderBottomWidth: 1,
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
});
