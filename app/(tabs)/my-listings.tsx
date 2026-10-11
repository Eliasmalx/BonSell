import { useTranslation } from 'react-i18next';
import { StyleSheet, FlatList, Alert, View, Text, Image, Pressable, RefreshControl } from 'react-native';
import { useEffect, useState, useCallback } from 'react';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedButton } from '@/components/themed-button';
import { LoadingState } from '@/components/states';
import { EmptyState } from '@/components/states';
import { Spacing, Radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth-provider';
import { useSupabase } from '@/lib/supabase';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function MyListingsScreen() {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const { user } = useAuth();
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchListings = useCallback(async (isRefresh = false) => {
    if (!supabase || !user) return;
    if (!isRefresh) setLoading(true);
    if (isRefresh) setRefreshing(true);

    try {
      const { data, error } = await supabase
        .from('listings')
        .select(`
          id,
          title,
          price_cents,
          status,
          created_at,
          listing_images (storage_path)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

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

      setListings(listingsWithImages);
    } catch (err) {
      console.error('Fetch my listings error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [supabase, user]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  if (!supabase || !user) {
    return null;
  }

  const onRefresh = () => fetchListings(true);

  const formatPrice = (cents: number) => {
    if (cents === 0) return t('listing.free');
    return `$${(cents / 100).toFixed(2)}`;
  };

  const renderItem = ({ item }: { item: any }) => (
    <Pressable
      key={item.id}
      style={styles.item}
      onPress={() => router.push(`/listing/${item.id}` as any)}
      accessibilityRole="button"
      accessibilityLabel={item.title}
    >
      <Image
        source={{ uri: item.images[0] || 'https://via.placeholder.com/100' }}
        style={styles.itemImage}
        resizeMode="cover"
      />
      <View style={styles.itemInfo}>
        <Text style={styles.itemTitle}>{item.title}</Text>
        <Text style={styles.itemPrice}>{formatPrice(item.price_cents)}</Text>
        <Text style={styles.itemStatus}>{item.status}</Text>
        <Text style={styles.itemDate}>{new Date(item.created_at).toLocaleDateString()}</Text>
      </View>
      <View style={styles.itemActions}>
        <ThemedButton
          title={t('listing.edit')}
          onPress={() => router.push(`/profile/edit/${item.id}` as any)}
          variant="outline"
          style={styles.actionBtn}
          accessibilityLabel={`${t('listing.edit')} ${item.title}`}
        />
        <ThemedButton
          title={t('listing.delete')}
          onPress={() => Alert.alert(
            t('listing.deleteConfirm'),
            '',
            [
              { text: t('common.cancel'), style: 'cancel' },
              { text: t('common.delete'), style: 'destructive', onPress: async () => {
                await supabase.from('listings').delete().eq('id', item.id);
                setListings((prev) => prev.filter((l) => l.id !== item.id));
              }},
            ]
          )}
          variant="secondary"
          style={styles.actionBtn}
          accessibilityLabel={`${t('listing.delete')} ${item.title}`}
        />
      </View>
    </Pressable>
  );

  if (loading) {
    return (
      <Screen title={t('profile.myListings')}>
        <LoadingState message={t('common.loading')} />
      </Screen>
    );
  }

  return (
    <Screen title={t('profile.myListings')}>
      <ThemedView style={styles.container}>
        {listings.length === 0 ? (
          <EmptyState
            title={t('myListings.empty.title') || 'No listings yet'}
            description={t('myListings.empty.description') || 'Create your first listing to get started'}
          />
        ) : (
          <FlatList
            data={listings}
            renderItem={renderItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          />
        )}
      </ThemedView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 10,
  },
  list: {
    paddingHorizontal: 16,
    gap: 12,
    paddingBottom: 20,
  },
  item: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  itemImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    resizeMode: 'cover',
  },
  itemInfo: {
    flex: 1,
    justifyContent: 'center',
    gap: 4,
  },
  itemTitle: {
    fontWeight: '600',
  },
  itemPrice: {
    color: '#007AFF',
    fontWeight: '600',
  },
  itemStatus: {
    fontSize: 12,
  },
  itemDate: {
    fontSize: 11,
    color: '#999',
  },
  itemActions: {
    flexDirection: 'column',
    gap: 8,
    justifyContent: 'center',
  },
  actionBtn: {
    width: '100%',
  },
});