import { useTranslation } from 'react-i18next';
import { StyleSheet, View, Text, Dimensions, Alert, Pressable } from 'react-native';
import { useState, useCallback, useEffect } from 'react';
import { FlashList } from '@shopify/flash-list';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedButton } from '@/components/themed-button';
import { LoadingState } from '@/components/states';
import { EmptyState } from '@/components/states';
import { Spacing, Radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth-provider';
import { getSupabase } from '@/lib/supabase';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const ITEM_WIDTH = (SCREEN_WIDTH - Spacing.four * 2 - Spacing.two) / 2;

const categoryOptions = [
  { id: '1', label: 'Housing', slug: 'housing' },
  { id: '2', label: 'Vehicles', slug: 'vehicles' },
  { id: '3', label: 'Boats & Diving', slug: 'boats-diving' },
  { id: '4', label: 'Jobs', slug: 'jobs' },
  { id: '5', label: 'Services', slug: 'services' },
  { id: '6', label: 'Tech & Electronics', slug: 'tech-electronics' },
  { id: '7', label: 'Home & Garden', slug: 'home-garden' },
  { id: '8', label: 'Fashion, Baby & Kids', slug: 'fashion-baby-kids' },
  { id: '9', label: 'Pets', slug: 'pets' },
  { id: '10', label: 'Flea Market & Free', slug: 'flea-market-free' },
  { id: '11', label: 'Events & Community', slug: 'events-community' },
];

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
  const { t } = useTranslation();
  const supabase = getSupabase();
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);

  const [filters, setFilters] = useState({
    query: '',
    categoryId: null as string | null,
    areaId: null as string | null,
    minPrice: '',
    maxPrice: '',
  });

  const fetchListings = useCallback(async (pageNum = 0, append = false) => {
    if (pageNum === 0) setLoading(true);
    else setLoadingMore(true);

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
    }
  }, [filters]);

  useEffect(() => {
    setTimeout(() => {
      fetchListings(0, false);
    }, 0);
  }, [fetchListings]);

  const handleFilterChange = (newFilters: Partial<typeof filters>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
    fetchListings(0, false);
  };

  const loadMore = () => {
    if (!loadingMore && hasMore) {
      fetchListings(page + 1, true);
    }
  };

  const renderItem = ({ item }: { item: any }) => (
    <Pressable key={item.id} style={styles.card} onPress={() => router.push(`/listing/${item.id}` as any)}>
      <Image
        source={{ uri: item.images[0] || 'https://via.placeholder.com/200' }}
        style={styles.cardImage}
        resizeMode="cover"
      />
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.cardPrice}>
          {item.price_cents === 0 ? 'Gratis' : `$${(item.price_cents / 100).toFixed(2)}`}
        </Text>
        <View style={styles.cardMeta}>
          {item.categories && <Text style={styles.cardMetaText}>{item.categories.slug}</Text>}
          {item.areas && <Text style={styles.cardMetaText}>{item.areas.slug}</Text>}
        </View>
      </View>
    </Pressable>
  );

  return (
    <Screen title={t('home.title')}>
      <ThemedView style={styles.container}>
        {/* Search Bar */}
        <ThemedView style={styles.searchBar}>
          <ThemedTextInput
            placeholder={t('home.searchPlaceholder')}
            value={filters.query}
            onChangeText={(text) => handleFilterChange({ query: text })}
            onSubmitEditing={() => {}}
            style={styles.searchInput}
          />
          <ThemedButton
            title="🔍"
            onPress={() => handleFilterChange({ query: filters.query })}
            variant="outline"
            style={styles.searchBtn}
          />
        </ThemedView>

        {/* Filters */}
        <ThemedView style={styles.filtersScroll}>
          <ThemedView style={styles.filterGroup}>
            <ThemedText variant="label" style={styles.filterLabel}>Categoría</ThemedText>
            <select
              value={filters.categoryId || ''}
              onChange={(e) => handleFilterChange({ categoryId: e.target.value || null })}
              style={styles.filterSelect}
            >
              <option value="">{t('home.allCategories')}</option>
              {categoryOptions.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </ThemedView>

          <ThemedView style={styles.filterGroup}>
            <ThemedText variant="label" style={styles.filterLabel}>Área</ThemedText>
            <select
              value={filters.areaId || ''}
              onChange={(e) => handleFilterChange({ areaId: e.target.value || null })}
              style={styles.filterSelect}
            >
              <option value="">{t('home.allAreas')}</option>
              {areaOptions.map((a) => (
                <option key={a.id} value={a.id}>{a.label}</option>
              ))}
            </select>
          </ThemedView>

          <ThemedView style={styles.filterGroup}>
            <ThemedText variant="label" style={styles.filterLabel}>Precio min</ThemedText>
            <ThemedTextInput
              placeholder="0"
              value={filters.minPrice}
              onChangeText={(text) => handleFilterChange({ minPrice: text })}
              keyboardType="numeric"
              style={styles.priceInput}
            />
          </ThemedView>

          <ThemedView style={styles.filterGroup}>
            <ThemedText variant="label" style={styles.filterLabel}>Precio máx</ThemedText>
            <ThemedTextInput
              placeholder="50000"
              value={filters.maxPrice}
              onChangeText={(text) => handleFilterChange({ maxPrice: text })}
              keyboardType="numeric"
              style={styles.priceInput}
            />
          </ThemedView>

          <ThemedButton
            title="Limpiar filtros"
            onPress={() => handleFilterChange({ query: '', categoryId: null, areaId: null, minPrice: '', maxPrice: '' })}
            variant="outline"
            fullWidth
          />
        </ThemedView>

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
            renderItem={({ item }) => (
              <Pressable style={styles.card} onPress={() => router.push(`/listing/${item.id}` as any)}>
                <Image
                  source={{ uri: item.images[0] || 'https://via.placeholder.com/200' }}
                  style={styles.cardImage}
                  resizeMode="cover"
                />
                <View style={styles.cardContent}>
                  <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
                  <Text style={styles.cardPrice}>
                    {item.price_cents === 0 ? 'Gratis' : `$${(item.price_cents / 100).toFixed(2)}`}
                  </Text>
                  <View style={styles.cardMeta}>
                    {item.categories && <Text style={styles.cardMetaText}>{item.categories.slug}</Text>}
                    {item.areas && <Text style={styles.cardMetaText}>{item.areas.slug}</Text>}
                  </View>
                </View>
              </Pressable>
            )}
            // @ts-ignore
            estimatedItemSize={280}
            numColumns={2}
            columnWidth={ITEM_WIDTH}
            onEndReached={loadMore}
            onEndReachedThreshold={0.5}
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
  searchBar: {
    flexDirection: 'row',
    gap: 8,
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
  },
  searchInput: {
    flex: 1,
  },
  searchBtn: {
    width: 48,
  },
  filtersScroll: {
    padding: 16,
    gap: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
  },
  filterGroup: {
    gap: 4,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
  },
  filterSelect: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    borderWidth: 1,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
    color: '#000',
  },
  priceInput: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    borderWidth: 1,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
    color: '#000',
  },
  card: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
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
    color: '#007AFF',
  },
  cardMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 4,
  },
  cardMetaText: {
    fontSize: 10,
    color: '#666',
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
});