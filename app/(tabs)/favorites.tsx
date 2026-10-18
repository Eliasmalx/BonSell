import { useTranslation } from 'react-i18next';
import { StyleSheet, FlatList, View, Text, Image, Pressable, RefreshControl } from 'react-native';
import { useEffect, useState, useCallback } from 'react';

import { Screen } from '@/components/screen';
import { EmptyState, LoadingState } from '@/components/states';
import { Colors, Spacing, Radius } from '@/constants/theme';
import { fontFamily } from '@/theme/tokens';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useFormatPrice } from '@/hooks/use-format-price';
import { useSupabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-provider';
import { SignInRequired } from '@/components/sign-in-required';
import { router } from 'expo-router';
import { ListingImagePlaceholder } from '@/components/listing-image-placeholder';

export default function FavoritesScreen() {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const formatPrice = useFormatPrice();
  const { user } = useAuth();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;
  const [favorites, setFavorites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchFavs = useCallback(async (isRefresh = false) => {
    if (!supabase || !user) return;
    if (!isRefresh) setLoading(true);
    if (isRefresh) setRefreshing(true);

    const { data, error } = await supabase
      .from('favorites')
      .select(`
        listing_id,
        listings:listing_id (
          id, title, price_cents, status, created_at,
          categories (slug),
          areas (slug),
          listing_images (storage_path)
        )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (!error && data) {
      const items = await Promise.all(
        data.map(async (f) => {
          const listing = f.listings as any;
          const img = listing?.listing_images?.[0];
          let url = null;
          if (img) {
            const { data: d } = supabase.storage.from('listing-images').getPublicUrl(img.storage_path);
            url = d.publicUrl;
          }
          return { ...listing, image: url };
        })
      );
      setFavorites(items.filter((i) => i.status === 'active'));
    }
    setLoading(false);
    setRefreshing(false);
  }, [supabase, user]);

  useEffect(() => {
    if (!supabase || !user) return;
    const run = async () => {
      await fetchFavs();
    };
    void run();
  }, [fetchFavs, supabase, user]);

  if (!supabase || !user) {
    return <SignInRequired title={t('favorites.title')} description={t('auth.signInToSeeFavorites')} />;
  }

  const onRefresh = () => fetchFavs(true);

  const renderItem = ({ item }: { item: any }) => (
    <Pressable
      style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.border, borderWidth: 1 }]}
      onPress={() => router.push(`/listing/${item.id}` as any)}
      accessibilityRole="button"
      accessibilityLabel={item.title}
    >
      {item.image ? (
        <Image source={{ uri: item.image }} style={styles.img} resizeMode="cover" />
      ) : (
        <ListingImagePlaceholder markSize={28} style={styles.img} />
      )}
      <View style={styles.content}>
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>{item.title}</Text>
        <Text style={[styles.price, { color: theme.primary }]}>{formatPrice(item.price_cents)}</Text>
      </View>
    </Pressable>
  );

  if (loading) {
    return <Screen title={t('favorites.title')}><LoadingState message={t('common.loading')} /></Screen>;
  }

  return (
    <Screen title={t('favorites.title')}>
      {favorites.length === 0 ? (
        <EmptyState icon="heart-outline" title={t('favorites.empty.title')} description={t('favorites.empty.description')} />
      ) : (
        <FlatList
          data={favorites}
          renderItem={renderItem}
          keyExtractor={(i) => i.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: Spacing.four, gap: Spacing.two },
  card: { flexDirection: 'row', borderRadius: Radius.lg, overflow: 'hidden' },
  img: { width: 100, height: 100 },
  content: { flex: 1, padding: Spacing.two },
  title: { fontFamily: fontFamily.semibold, marginBottom: 4 },
  price: { fontFamily: fontFamily.semibold },
});
