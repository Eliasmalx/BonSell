import { useTranslation } from 'react-i18next';
import {
  StyleSheet,
  Image,
  View,
  Text,
  Dimensions,
  ScrollView,
  Alert,
  Linking,
} from 'react-native';
import { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedButton } from '@/components/themed-button';
import { LoadingState } from '@/components/states';
import { EmptyState } from '@/components/states';
import { Spacing, Radius, Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/lib/auth-provider';
import { useSupabase } from '@/lib/supabase';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IMAGE_WIDTH = SCREEN_WIDTH - Spacing.four * 2;

export default function ListingDetailScreen() {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;
  const [listing, setListing] = useState<any>(null);
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [favLoading, setFavLoading] = useState(false);

  useEffect(() => {
    if (!supabase || !id) return;
    const fetchListing = async () => {
      setLoading(true);
      try {
        const { data: listingData, error: listingError } = await supabase
          .from('listings')
          .select(
            `
            *,
            categories (slug, sort_order),
            areas (slug, sort_order),
            profiles!listings_user_id_fkey (id, display_name, avatar_url, created_at)
          `,
          )
          .eq('id', id)
          .single();

        if (listingError) throw listingError;

        const { data: imagesData, error: imagesError } = await supabase
          .from('listing_images')
          .select('storage_path, sort_order')
          .eq('listing_id', id)
          .order('sort_order', { ascending: true });

        if (imagesError) throw imagesError;

        const imageUrls = await Promise.all(
          imagesData.map(async (img) => {
            const { data } = supabase.storage.from('listing-images').getPublicUrl(img.storage_path);
            return data.publicUrl;
          }),
        );

        setListing(listingData);
        setImages(imageUrls);
      } catch (err) {
        console.error('Fetch listing error:', err);
        setError(t('listing.fetchError'));
      } finally {
        setLoading(false);
      }
    };
    fetchListing();
  }, [supabase, id, t]);

  useEffect(() => {
    if (!supabase || !user || !id) return;
    const checkFav = async () => {
      const { data } = await supabase
        .from('favorites')
        .select('listing_id')
        .eq('user_id', user.id)
        .eq('listing_id', id)
        .single();
      setIsFavorite(!!data);
    };
    checkFav();
  }, [supabase, user, id]);

  if (!supabase) {
    return null;
  }

  const promptSignIn = (message: string) => {
    Alert.alert(t('auth.required'), message, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('auth.signInAction'), onPress: () => router.push('/(auth)/signin' as any) },
    ]);
  };

  const handleToggleFavorite = async () => {
    if (!user) {
      promptSignIn(t('auth.signInToFavorite'));
      return;
    }
    setFavLoading(true);
    try {
      if (isFavorite) {
        await supabase.from('favorites').delete().eq('user_id', user.id).eq('listing_id', id);
        setIsFavorite(false);
      } else {
        await supabase.from('favorites').insert({ user_id: user.id, listing_id: id });
        setIsFavorite(true);
      }
    } catch (err) {
      Alert.alert(t('common.error'), String(err));
    } finally {
      setFavLoading(false);
    }
  };

  const handleContact = async () => {
    if (!listing) return;
    if (!user) {
      promptSignIn(t('auth.signInToContact'));
      return;
    }
    const { data, error } = await supabase.rpc('get_seller_contact', { p_listing: id });
    if (error || !data?.phone_e164) {
      Alert.alert(t('common.info'), t('listing.noContact'));
      return;
    }
    const whatsappUrl = `https://wa.me/${data.phone_e164.replace(/\D/g, '')}`;
    Linking.openURL(whatsappUrl);
  };

  const handleReport = () => {
    if (!user) {
      promptSignIn(t('auth.signInToReport'));
      return;
    }
    router.push(`/report/${id}` as any);
  };

  const handleDelete = async () => {
    Alert.alert(t('listing.deleteConfirm'), '', [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('listings').delete().eq('id', id);
          if (!error) router.back();
        },
      },
    ]);
  };

  if (loading) {
    return (
      <Screen>
        <LoadingState message={t('common.loading')} />
      </Screen>
    );
  }

  if (error || !listing) {
    return (
      <Screen>
        <EmptyState
          title={t('listing.notFound')}
          description={error || t('listing.notFoundDesc')}
        />
      </Screen>
    );
  }

  const isOwner = listing.user_id === user?.id;
  const priceText =
    listing.price_cents === 0 ? t('listing.free') : `$${(listing.price_cents / 100).toFixed(2)}`;

  return (
    <Screen>
      <ThemedView style={styles.container}>
        {images.length > 0 && (
          <ThemedView style={[styles.carousel, { backgroundColor: theme.surface }]}>
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) =>
                setCurrentImageIndex(Math.round(e.nativeEvent.contentOffset.x / IMAGE_WIDTH))
              }
              style={styles.carouselScroll}
              contentContainerStyle={styles.carouselContent}
            >
              {images.map((uri, index) => (
                <Image
                  key={index}
                  source={{ uri }}
                  style={[styles.carouselImage, { width: IMAGE_WIDTH }]}
                  resizeMode="cover"
                />
              ))}
            </ScrollView>
            {images.length > 1 && (
              <ThemedView style={styles.dotsContainer}>
                {images.map((_, index) => (
                  <ThemedView
                    key={index}
                    style={[
                      styles.dot,
                      { backgroundColor: theme.primaryContrast },
                      index === currentImageIndex && styles.dotActive,
                    ]}
                  />
                ))}
              </ThemedView>
            )}
          </ThemedView>
        )}

        <ThemedView style={styles.content}>
          <ThemedView style={styles.header}>
            <ThemedView style={styles.headerLeft}>
              <ThemedText variant="title" style={styles.title}>
                {listing.title}
              </ThemedText>
              <ThemedText variant="subtitle" style={[styles.price, { color: theme.primary }]}>
                {priceText}
              </ThemedText>
            </ThemedView>
            <ThemedView style={styles.headerRight}>
              <ThemedButton
                title={isFavorite ? t('listing.unfavorite') : t('listing.favorite')}
                onPress={handleToggleFavorite}
                disabled={favLoading}
                variant={isFavorite ? 'secondary' : 'outline'}
                icon={<Ionicons name={isFavorite ? 'heart' : 'heart-outline'} size={20} />}
              />
            </ThemedView>
          </ThemedView>

          <ThemedView style={styles.meta}>
            {listing.categories && (
              <ThemedView style={styles.metaItem}>
                <Ionicons name="grid-outline" size={16} color={theme.textSecondary} />
                <ThemedText variant="muted">
                  {t(`categories.${String(listing.categories.slug)}`)}
                </ThemedText>
              </ThemedView>
            )}
            {listing.areas && (
              <ThemedView style={styles.metaItem}>
                <Ionicons name="location-outline" size={16} color={theme.textSecondary} />
                <ThemedText variant="muted">{listing.areas.slug}</ThemedText>
              </ThemedView>
            )}
            {listing.condition && (
              <ThemedView style={styles.metaItem}>
                <Ionicons name="build-outline" size={16} color={theme.textSecondary} />
                <ThemedText variant="muted">{listing.condition}</ThemedText>
              </ThemedView>
            )}
            {listing.is_negotiable && (
              <ThemedView style={styles.metaItem}>
                <Ionicons name="cash-outline" size={16} color={theme.textSecondary} />
                <ThemedText variant="muted">{t('listing.negotiable')}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>

          <ThemedView style={styles.descriptionSection}>
            <ThemedText variant="subtitle" style={styles.sectionTitle}>
              {t('listing.description')}
            </ThemedText>
            <ThemedText variant="default">
              {listing.description || t('listing.noDescription')}
            </ThemedText>
          </ThemedView>

          <ThemedView style={styles.sellerSection}>
            <ThemedText variant="subtitle" style={styles.sectionTitle}>
              {t('listing.sellerInfo')}
            </ThemedText>
            <ThemedView style={styles.sellerRow}>
              <View
                style={[
                  styles.sellerAvatar,
                  { backgroundColor: theme.primary },
                  !listing.profiles?.avatar_url && [
                    styles.avatarPlaceholder,
                    { backgroundColor: theme.backgroundElement },
                  ],
                ]}
              >
                <Text
                  style={{
                    fontSize: 24,
                    fontWeight: '600',
                    color: listing.profiles?.avatar_url ? theme.primaryContrast : theme.text,
                  }}
                >
                  {listing.profiles?.display_name?.[0]?.toUpperCase() || 'U'}
                </Text>
              </View>
              <ThemedView style={styles.sellerInfo}>
                <ThemedText variant="default" style={styles.sellerName}>
                  {listing.profiles?.display_name || t('common.unknown')}
                </ThemedText>
              </ThemedView>
            </ThemedView>
          </ThemedView>

          <ThemedView style={styles.actions}>
            <ThemedButton
              title={t('listing.contact')}
              onPress={handleContact}
              fullWidth
              icon={<Ionicons name="chatbubbles-outline" size={20} />}
            />
            {isOwner && (
              <ThemedButton
                title={t('common.delete')}
                onPress={handleDelete}
                variant="secondary"
                fullWidth
              />
            )}
            <ThemedButton
              title={t('listing.report')}
              onPress={handleReport}
              variant="outline"
              fullWidth
            />
          </ThemedView>
        </ThemedView>
      </ThemedView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  carousel: { width: '100%', height: 300 },
  carouselScroll: { flex: 1 },
  carouselContent: { paddingHorizontal: Spacing.two },
  carouselImage: { height: 300, borderRadius: Radius.md },
  dotsContainer: {
    position: 'absolute',
    bottom: Spacing.three,
    flexDirection: 'row',
    alignSelf: 'center',
    gap: 6,
  },
  dot: { width: 8, height: 8, borderRadius: 4, opacity: 0.5 },
  dotActive: { width: 16, borderRadius: 4, opacity: 1 },
  content: { padding: Spacing.four, gap: Spacing.four },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  headerLeft: { flex: 1 },
  headerRight: { marginLeft: Spacing.two },
  title: { marginBottom: Spacing.half },
  price: { fontSize: 24, fontWeight: '700' },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  descriptionSection: { gap: Spacing.half },
  sectionTitle: { marginBottom: Spacing.half },
  sellerSection: { gap: Spacing.two, paddingTop: Spacing.two, borderTopWidth: 1 },
  sellerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  sellerAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarPlaceholder: {},
  sellerInfo: { flex: 1, gap: 2 },
  sellerName: { fontWeight: '600' },
  actions: {
    gap: Spacing.two,
    marginTop: Spacing.four,
    paddingTop: Spacing.four,
    borderTopWidth: 1,
  },
});
