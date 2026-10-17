import { useTranslation } from 'react-i18next';
import { StyleSheet, FlatList, Alert, Platform, View, Text, Image, Pressable, RefreshControl } from 'react-native';
import { useEffect, useState, useCallback } from 'react';

import { Screen } from '@/components/screen';
import { ThemedView } from '@/components/themed-view';
import { ThemedButton } from '@/components/themed-button';
import { EmptyState, LoadingState } from '@/components/states';
import { Radius, Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/lib/auth-provider';
import { useSupabase } from '@/lib/supabase';
import { router } from 'expo-router';
import { SignInRequired } from '@/components/sign-in-required';

export default function MyListingsScreen() {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const { user } = useAuth();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;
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
        .neq('status', 'removed')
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
    const run = async () => {
      await fetchListings();
    };
    void run();
  }, [fetchListings]);

  if (!supabase || !user) {
    return <SignInRequired title={t('profile.myListings')} description={t('auth.signInToSeeYourListings')} />;
  }

  const onRefresh = () => fetchListings(true);

  const handleDelete = async (item: any) => {
    const { error } = await supabase.from('listings').update({ status: 'removed' }).eq('id', item.id);
    if (error) {
      Alert.alert(t('common.error'));
      return;
    }
    setListings((prev) => prev.filter((listing) => listing.id !== item.id));
  };

  const confirmDelete = (item: any) => {
    const message = t('listing.deleteConfirm');

    if (Platform.OS === 'web') {
      if (globalThis.confirm(message)) void handleDelete(item);
      return;
    }

    Alert.alert(message, '', [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => void handleDelete(item),
      },
    ]);
  };

  const formatPrice = (cents: number) => {
    if (cents === 0) return t('listing.free');
    return `$${(cents / 100).toFixed(2)}`;
  };

  const formatStatus = (status: string) => {
    const supportedStatuses = ['active', 'paused', 'sold'];
    return t(supportedStatuses.includes(status) ? `listing.status.${status}` : 'listing.status.label');
  };

  const renderItem = ({ item }: { item: any }) => (
    <View
      style={[styles.item, { backgroundColor: theme.backgroundElement, borderColor: theme.border, borderWidth: 1 }]}
    >
      <Pressable
        style={styles.itemMain}
        onPress={() => router.push(`/listing/${item.id}` as any)}
        accessibilityRole="button"
        accessibilityLabel={item.title}
      >
        <Image
          source={{ uri: item.images?.[0] || 'https://via.placeholder.com/100' }}
          style={styles.itemImage}
          resizeMode="cover"
        />
        <View style={styles.itemInfo}>
          <Text style={[styles.itemTitle, { color: theme.text }]}>{item.title}</Text>
          <Text style={[styles.itemPrice, { color: theme.primary }]}>{formatPrice(item.price_cents)}</Text>
          <Text style={[styles.itemStatus, { color: theme.textSecondary }]}>{formatStatus(item.status)}</Text>
          <Text style={[styles.itemDate, { color: theme.textSecondary }]}>{new Date(item.created_at).toLocaleDateString()}</Text>
        </View>
      </Pressable>
      <View style={styles.itemActions}>
        <ThemedButton
          title={t('listing.edit')}
          onPress={() => router.push(`/profile/edit/${item.id}` as any)}
          variant="outline"
          accessibilityLabel={`${t('listing.edit')} ${item.title}`}
        />
        <ThemedButton
          title={t('listing.delete')}
          onPress={() => confirmDelete(item)}
          variant="secondary"
          accessibilityLabel={`${t('listing.delete')} ${item.title}`}
        />
      </View>
    </View>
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
            title={t('myListings.empty.title')}
            description={t('myListings.empty.description')}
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
    borderRadius: Radius.lg,
    padding: 12,
    gap: 12,
  },
  itemMain: {
    flex: 1,
    flexDirection: 'row',
    gap: 12,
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
    fontWeight: '600',
  },
  itemStatus: {
    fontSize: 12,
  },
  itemDate: {
    fontSize: 11,
  },
  itemActions: {
    flexDirection: 'column',
    gap: 8,
    justifyContent: 'center',
  },
});
