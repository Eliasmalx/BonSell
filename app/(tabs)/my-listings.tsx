import { useTranslation } from 'react-i18next';
import { StyleSheet, FlatList, Alert } from 'react-native';
import { useEffect, useState } from 'react';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedButton } from '@/components/themed-button';
import { LoadingState } from '@/components/states';
import { EmptyState } from '@/components/states';
import { Spacing, Radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth-provider';
import { getSupabase } from '@/lib/supabase';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'react-native';

interface Listing {
  id: string;
  title: string;
  price_cents: number;
  status: string;
  created_at: string;
  images: string[];
}

export default function MyListingsScreen() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const supabase = getSupabase();
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchListings = async () => {
    if (!user) return;
    setLoading(true);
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
    }
  };

  useEffect(() => {
    setTimeout(() => {
      fetchListings();
    }, 0);
  }, [fetchListings]);

  const formatPrice = (cents: number) => {
    if (cents === 0) return 'Gratis';
    return `$${(cents / 100).toFixed(2)}`;
  };

  const handleEdit = (listing: any) => {
    router.push(`/profile/edit/${listing.id}` as any);
  };

  const handleDelete = (listing: any) => {
    Alert.alert(
      'Eliminar anuncio',
      '¿Estás seguro de que quieres eliminar este anuncio?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: async () => {
          const { error } = await supabase.from('listings').delete().eq('id', listing.id);
          if (!error) fetchListings();
        }},
      ]
    );
  };

  const renderItem = ({ item }: { item: any }) => (
    <ThemedView key={item.id} style={styles.item}>
      <Image
        source={{ uri: item.images[0] || 'https://via.placeholder.com/100' }}
        style={styles.itemImage}
        resizeMode="cover"
      />
      <ThemedView style={styles.itemInfo}>
        <ThemedText variant="subtitle" style={styles.itemTitle}>{item.title}</ThemedText>
        <ThemedText variant="muted" style={styles.itemPrice}>
          {item.price_cents === 0 ? 'Gratis' : `$${(item.price_cents / 100).toFixed(2)}`}
        </ThemedText>
        <ThemedText variant="muted" style={styles.itemStatus}>
          {item.status}
        </ThemedText>
        <ThemedText variant="muted" style={styles.itemDate}>
          {new Date(item.created_at).toLocaleDateString()}
        </ThemedText>
      </ThemedView>
      <ThemedView style={styles.itemActions}>
        <ThemedButton
          title="Editar"
          onPress={() => router.push(`/profile/edit/${item.id}` as any)}
          variant="outline"
          style={styles.actionBtn}
        />
        <ThemedButton
          title="Eliminar"
          onPress={() => Alert.alert(
            'Eliminar',
            '¿Eliminar este anuncio?',
            [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Eliminar', style: 'destructive', onPress: async () => {
                await supabase.from('listings').delete().eq('id', item.id);
                fetchListings();
              }},
            ]
          )}
          variant="secondary"
          style={styles.actionBtn}
        />
      </ThemedView>
    </ThemedView>
  );

  if (loading) {
    return (
      <Screen title="Mis anuncios">
        <LoadingState message="Cargando..." />
      </Screen>
    );
  }

  return (
    <Screen title="Mis anuncios">
      <ThemedView style={styles.container}>
        {listings.length === 0 ? (
          <EmptyState
            title="No tienes anuncios"
            description="Publica tu primer anuncio para empezar"
          />
        ) : (
          <FlatList
            data={listings}
            renderItem={renderItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            ListEmptyComponent={
              <EmptyState
                title="No tienes anuncios"
                description="Publica tu primer anuncio para empezar"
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