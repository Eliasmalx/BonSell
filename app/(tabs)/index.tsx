import { useTranslation } from 'react-i18next';
import { StyleSheet, View, Text, Dimensions, Pressable, RefreshControl } from 'react-native';
import { useState, useCallback } from 'react';
import { FlashList } from '@shopify/flash-list';
import { router, useFocusEffect } from 'expo-router';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedButton } from '@/components/themed-button';
import { LoadingState } from '@/components/states';
import { EmptyState } from '@/components/states';
import { Spacing, Radius, Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/lib/auth-provider';
import { useSupabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'react-native';
import { BrandMark } from '@/components/brand-mark';
import { CategoryStrip } from '@/components/category-strip';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const ITEM_WIDTH = (SCREEN_WIDTH - Spacing.four * 2 - Spacing.two) / 2;

const areaOptions = [
  { id: '1', label: 'Kralendijk' },
  { id: '2', label: 'Rincon' },
  { id: '3', label: 'Playa' },
  { id: '4', label: 'Hato' },
  { id: '5', label: 'Antriol' },
  { id: '6', label: 'Nikiboko' },
  { id: '7', label: 'Sorobon' },
  { id: '8', label: 'Belnem' },
];

interface Listing {
  id: string;
  title: string;
  price_cents: number;
  status: string;
  created_at: string;
  images: string[];
  categories: { slug: string } | null;
  areas: { slug: string } | null;
}

export default function HomeScreen() {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);

  const [filters, setFilters] = useState({
    query: '',
    categoryId: null as string | null,
    areaId: null as string | null,
    minPrice: '',
    maxPrice: '',
  });

  const fetchListings = useCallback(async (pageNum = 0, append = false, isRefresh = false) => {
    if (!supabase) return;
    if (pageNum === 0 && !isRefresh) setLoading(true);
    if (pageNum > 0) setLoadingMore(true);
    if (isRefresh) setRefreshing(true);

    try {
      let query = supabase
        .from('listings')
        .select(`
          id,
          title,
          price_cents,
          status,
          created_at,
          categories (slug),
          areas (slug),
          listing_images (storage_path)
        `)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .range(pageNum * 20, (pageNum + 1) * 20 - 1);

      if (filters.query.trim()) {
        query = query.textSearch('title,description', filters.query.trim());
      }
      if (filters.categoryId) {
        query = query.eq('category_id', parseInt(filters.categoryId, 10));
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
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
    }
  }, [filters, supabase]);

  useFocusEffect(
    useCallback(() => {
      if (!supabase) return;

      void fetchListings(0, false);
    }, [fetchListings, supabase]),
  );

  if (!supabase) {
    return null;
  }

  const handleFilterChange = (newFilters: Partial<typeof filters>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
    fetchListings(0, false);
  };

  const loadMore = () => {
    if (!loadingMore && hasMore) {
      fetchListings(page + 1, true);
    }
  };

  const onRefresh = () => {
    fetchListings(0, false, true);
  };

  const renderItem = ({ item }: { item: any }) => (
    <Pressable
      key={item.id}
      style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.border, borderWidth: 1 }]}
      onPress={() => router.push(`/listing/${item.id}` as any)}
      accessibilityRole="button"
      accessibilityLabel={item.title}
    >
      <Image
        source={{ uri: item.images[0] || 'https://via.placeholder.com/200' }}
        style={styles.cardImage}
        resizeMode="cover"
      />
      <View style={styles.cardContent}>
        <Text style={[styles.cardTitle, { color: theme.text }]} numberOfLines={2}>{item.title}</Text>
        <Text style={[styles.cardPrice, { color: theme.primary }]}>
          {item.price_cents === 0 ? t('listing.free') : `$${(item.price_cents / 100).toFixed(2)}`}
        </Text>
        <View style={styles.cardMeta}>
          {item.categories && <Text style={[styles.cardMetaText, { color: theme.textSecondary, backgroundColor: theme.background }]}>{String(item.categories.slug)}</Text>}
          {item.areas && <Text style={[styles.cardMetaText, { color: theme.textSecondary, backgroundColor: theme.background }]}>{String(item.areas.slug)}</Text>}
        </View>
      </View>
    </Pressable>
  );

  return (
    <Screen>
      <ThemedView style={styles.container}>
        <ThemedView style={styles.hero}>
          <BrandMark appName={t('common.appName')} />
          <ThemedText variant="subtitle" style={styles.welcome}>
            {t('home.welcome')}
          </ThemedText>
        </ThemedView>

        {/* Search Bar */}
        <ThemedView style={[styles.searchBar, { backgroundColor: theme.background, borderBottomColor: theme.border }]}>
          <ThemedTextInput
            placeholder={t('home.searchPlaceholder')}
            value={filters.query}
            onChangeText={(text) => handleFilterChange({ query: text })}
            style={styles.searchInput}
          />
          <ThemedButton
            title="🔍"
            onPress={() => handleFilterChange({ query: filters.query })}
            variant="outline"
            style={styles.searchBtn}
            accessibilityLabel={t('home.search')}
          />
        </ThemedView>

        <ThemedText variant="subtitle" style={styles.sectionTitle}>
          {t('home.categories')}
        </ThemedText>
        <CategoryStrip
          selectedId={filters.categoryId}
          onSelect={(categoryId) => setFilters((prev) => ({ ...prev, categoryId }))}
        />

        {/* Results */}
        {loading ? (
          <LoadingState message={t('common.loading')} />
        ) : listings.length === 0 ? (
          <EmptyState
            title={t('home.empty.title')}
            description={t('home.empty.description')}
          />
        ) : (
          // @ts-ignore
          <FlashList
            data={listings}
            renderItem={renderItem}
            // @ts-ignore
            estimatedItemSize={280}
            numColumns={2}
            columnWidth={ITEM_WIDTH}
            onEndReached={loadMore}
            onEndReachedThreshold={0.5}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            ListEmptyComponent={
              <EmptyState
                title={t('home.empty.title')}
                description={t('home.empty.description')}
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
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.two,
    gap: Spacing.one,
  },
  welcome: {
    maxWidth: 320,
  },
  sectionTitle: {
    paddingHorizontal: Spacing.four,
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
  searchBtn: {
    width: 48,
  },
  card: {
    width: '48%',
    borderRadius: Radius.lg,
    overflow: 'hidden',
    marginBottom: 8,
  },
  cardImage: {
    width: '100%',
    height: 160,
    resizeMode: 'cover',
  },
  cardContent: {
    padding: 8,
    gap: 4,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  cardPrice: {
    fontSize: 16,
    fontWeight: '700',
  },
  cardMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 4,
  },
  cardMetaText: {
    fontSize: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
});
