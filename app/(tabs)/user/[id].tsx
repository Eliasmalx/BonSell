import { Ionicons } from '@expo/vector-icons';
import { FlashList } from '@shopify/flash-list';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { FloatingNotice } from '@/components/floating-notice';
import { ListingCard } from '@/components/listing-card';
import { RatingSummary } from '@/components/rating-summary';
import { ReviewList } from '@/components/review-list';
import { Screen } from '@/components/screen';
import { useProfileFacts } from '@/components/seller-summary';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { ThemedText } from '@/components/themed-text';
import { UserAvatar } from '@/components/user-avatar';
import { getCategoryIcon } from '@/hooks/use-categories';
import { useFavoriteIds } from '@/hooks/use-favorite-ids';
import { useFormatPrice } from '@/hooks/use-format-price';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { getHomeGrid } from '@/lib/home-grid';
import { coverImagePath } from '@/lib/listing-images';
import { useAuth } from '@/lib/auth-provider';
import { fetchReviews, type Review } from '@/lib/ratings';
import { reportHref } from '@/lib/reports';
import { signInHref } from '@/lib/return-to';
import { useSupabase } from '@/lib/supabase';
import { spacing, useTheme } from '@/theme/tokens';
import { reportError } from '@/lib/monitoring';
import { useFormatDate } from '@/hooks/use-format-date';
import { areaLabel } from '@/hooks/use-areas';
import { PUBLIC_PROFILE_FIELDS, type PublicProfile } from '@/lib/public-profile';

/** Public seller profile: who they are, their rating and their active listings. */
/** The columns the seller's listings query selects. */
type SellerListingRow = {
  id: string;
  title: string;
  price_cents: number;
  created_at: string;
  categories: { slug: string } | null;
  areas: { slug: string } | null;
  listing_images: { storage_path: string; thumb_path: string | null; sort_order: number }[] | null;
};

type SellerListing = SellerListingRow & { coverUrl: string | undefined };

export default function UserProfileScreen() {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const { colors } = useTheme();
  const formatPrice = useFormatPrice();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const viewerId = user?.id;
  const { width, mode, isMobile, horizontalPadding, maxContentWidth } = useResponsiveLayout();
  const grid = getHomeGrid(width, mode, horizontalPadding, maxContentWidth);
  const halfGap = grid.gap / 2;
  const {
    ids: favoriteIds,
    refresh: refreshFavorites,
    toggle: toggleFavorite,
    toggleFailed: favoriteToggleFailed,
    signedIn,
  } = useFavoriteIds();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [listings, setListings] = useState<SellerListing[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const { name, facts, average, count } = useProfileFacts(profile);

  // Bumped by "retry" to run the load effect again.
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!supabase || !id) return;
    let active = true;
    const load = async () => {
      try {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select(PUBLIC_PROFILE_FIELDS)
          .eq('id', id)
          .maybeSingle();
        if (profileError) throw profileError;
        if (!active) return;
        setProfile(profileData as PublicProfile | null);
        if (!profileData) return;

        const latestReviews = await fetchReviews(supabase, String(id));
        if (!active) return;
        setReviews(latestReviews);

        // RLS only exposes active listings to other users.
        const { data, error: listingsError } = await supabase
          .from('listings')
          .select(
            'id, title, price_cents, created_at, categories (slug), areas (slug), listing_images (storage_path, thumb_path, sort_order)',
          )
          .eq('user_id', id)
          .eq('status', 'active')
          .order('created_at', { ascending: false });
        if (listingsError) throw listingsError;
        if (!active) return;
        setListings(
          ((data ?? []) as unknown as SellerListingRow[]).map((listing) => {
            const cover = coverImagePath(listing.listing_images);
            return {
              ...listing,
              coverUrl: cover
                ? supabase.storage.from('listing-images').getPublicUrl(cover).data.publicUrl
                : undefined,
            };
          }),
        );
      } catch (err) {
        reportError('Fetch profile', err);
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [supabase, id, reloadKey]);

  useEffect(() => {
    void refreshFavorites();
  }, [refreshFavorites]);

  if (!supabase) return null;

  if (loading) {
    return (
      <Screen showBack>
        <LoadingState message={t('common.loading')} />
      </Screen>
    );
  }

  if (error || !profile) {
    return (
      <Screen showBack>
        {error ? (
          <ErrorState
            title={t('common.error')}
            actionLabel={t('common.retry')}
            onAction={() => {
              setLoading(true);
              setError(false);
              setReloadKey((key) => key + 1);
            }}
          />
        ) : (
          <EmptyState title={t('user.notFound')} description={t('user.notFoundDesc')} />
        )}
      </Screen>
    );
  }

  const handleToggleFavorite = (listingId: string) => {
    if (!signedIn) {
      router.push(signInHref(`/user/${id}`));
      return;
    }
    void toggleFavorite(listingId);
  };

  const renderItem = ({ item }: { item: SellerListing }) => {
    const categorySlug = item.categories ? String(item.categories.slug) : undefined;
    const areaSlug = item.areas ? String(item.areas.slug) : undefined;
    const priceLabel = formatPrice(item.price_cents);
    const listingId = String(item.id);
    return (
      <View style={{ paddingHorizontal: halfGap, paddingBottom: grid.gap }}>
        <ListingCard
          title={item.title}
          priceLabel={priceLabel}
          categoryLabel={categorySlug ? t(`categories.${categorySlug}`) : undefined}
          categoryIcon={getCategoryIcon(categorySlug)}
          areaLabel={areaSlug ? areaLabel(t, areaSlug) : undefined}
          dateLabel={formatDate(item.created_at)}
          imageUrl={item.coverUrl}
          onPress={() => router.push(`/listing/${listingId}`)}
          accessibilityLabel={t('listing.cardLabel', { title: item.title, price: priceLabel })}
          isFavorite={favoriteIds.has(listingId)}
          onToggleFavorite={() => handleToggleFavorite(listingId)}
          favoriteLabel={
            favoriteIds.has(listingId) ? t('listing.unfavorite') : t('listing.favorite')
          }
        />
      </View>
    );
  };

  const header = (
    <View style={[styles.header, { paddingHorizontal: halfGap }]}>
      <View style={[styles.identity, !isMobile && styles.identityRow]}>
        <UserAvatar
          name={profile.display_name}
          url={profile.avatar_url}
          size={isMobile ? 80 : 96}
        />
        <View style={[styles.identityText, isMobile && styles.identityTextCentered]}>
          <ThemedText variant="h1" style={isMobile && styles.centered}>
            {name}
          </ThemedText>
          {facts ? (
            <ThemedText variant="bodySmall" style={isMobile && styles.centered}>
              {facts}
            </ThemedText>
          ) : null}
          <RatingSummary average={average} count={count} />
        </View>
      </View>

      {profile.bio ? (
        <View style={[styles.section, { borderColor: colors.border }]}>
          <ThemedText variant="h3">{t('user.about')}</ThemedText>
          <ThemedText>{profile.bio}</ThemedText>
        </View>
      ) : null}

      {reviews.length > 0 ? (
        <View style={[styles.section, { borderColor: colors.border }]}>
          <ThemedText variant="h3">{t('ratings.reviews')}</ThemedText>
          <ReviewList reviews={reviews} />
        </View>
      ) : null}

      <ThemedText variant="h3" style={styles.listingsTitle}>
        {t('user.listings', { name })}
      </ThemedText>
    </View>
  );

  return (
    <Screen fullBleed showBack>
      <FlashList
        key={grid.columns}
        data={listings}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        extraData={favoriteIds}
        numColumns={grid.columns}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View style={{ paddingHorizontal: halfGap }}>
            <EmptyState title={t('user.noListings')} />
          </View>
        }
        ListFooterComponent={
          // Anyone but the user themselves can report a profile (signing in first if needed).
          viewerId === id ? null : (
            <Pressable
              onPress={() => {
                const href = reportHref({ type: 'user', id: String(id) });
                router.push(viewerId ? href : signInHref(href));
              }}
              accessibilityRole="button"
              style={({ pressed }) => [styles.reportLink, pressed && styles.pressed]}
            >
              <Ionicons name="flag-outline" size={16} color={colors.textSecondary} />
              <ThemedText variant="bodySmall">{t('report.reportUser')}</ThemedText>
            </Pressable>
          )
        }
        contentContainerStyle={{
          paddingHorizontal: grid.sidePadding - halfGap,
          paddingTop: spacing.four,
          paddingBottom: spacing.five,
        }}
      />
      <FloatingNotice message={favoriteToggleFailed ? t('favorites.toggleError') : null} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.four, paddingBottom: spacing.three },
  identity: { alignItems: 'center', gap: spacing.three },
  identityRow: { flexDirection: 'row', gap: spacing.four },
  identityText: { gap: spacing.one, flexShrink: 1 },
  identityTextCentered: { alignItems: 'center' },
  centered: { textAlign: 'center' },
  section: { gap: spacing.two, borderTopWidth: 1, paddingTop: spacing.four },
  listingsTitle: { marginTop: spacing.two },
  reportLink: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: spacing.one,
    minHeight: 44,
    paddingHorizontal: spacing.two,
    marginTop: spacing.three,
  },
  pressed: { opacity: 0.8 },
});
