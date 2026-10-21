import { FlashList } from '@shopify/flash-list';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { FloatingNotice } from '@/components/floating-notice';
import { ListingCard } from '@/components/listing-card';
import { Screen } from '@/components/screen';
import { SignInRequired } from '@/components/sign-in-required';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { ThemedText } from '@/components/themed-text';
import { areas } from '@/constants/areas';
import { getCategoryIcon } from '@/hooks/use-categories';
import { useFavoriteIds } from '@/hooks/use-favorite-ids';
import { useFormatPrice } from '@/hooks/use-format-price';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { useAuth } from '@/lib/auth-provider';
import {
  FAVORITE_LISTING_SELECT,
  toFavoriteListings,
  type FavoriteListing,
  type FavoriteRow,
} from '@/lib/favorites';
import { getHomeGrid } from '@/lib/home-grid';
import { useSupabase } from '@/lib/supabase';
import { spacing, useTheme } from '@/theme/tokens';
import { reportError } from '@/lib/monitoring';

/**
 * The signed-in user's saved listings as a grid. Unsaving keeps the card (with
 * an empty heart) so it can be undone; the list is rebuilt on the next visit.
 */
export default function FavoritesScreen() {
  const supabase = useSupabase();
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const formatPrice = useFormatPrice();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const { width, mode, horizontalPadding, maxContentWidth } = useResponsiveLayout();
  const grid = getHomeGrid(width, mode, horizontalPadding, maxContentWidth);
  // Each cell pads half the gap on both sides, so gaps between cards are uniform.
  const halfGap = grid.gap / 2;
  const {
    ids: favoriteIds,
    refresh: refreshFavorites,
    toggle: toggleFavorite,
    toggleFailed: favoriteToggleFailed,
  } = useFavoriteIds();
  const [favorites, setFavorites] = useState<FavoriteListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const fetchFavorites = useCallback(
    async (isRefresh = false) => {
      if (!supabase || !userId) return;
      if (isRefresh) setRefreshing(true);
      setError(false);
      try {
        // The ids drive the hearts; load them with the list so a tap never toggles stale state.
        const [{ data, error: fetchError }] = await Promise.all([
          supabase
            .from('favorites')
            .select(FAVORITE_LISTING_SELECT)
            .eq('user_id', userId)
            .order('created_at', { ascending: false }),
          refreshFavorites(),
        ]);
        if (fetchError) throw fetchError;
        setFavorites(
          toFavoriteListings(
            (data ?? []) as unknown as FavoriteRow[],
            (path) => supabase.storage.from('listing-images').getPublicUrl(path).data.publicUrl,
          ),
        );
      } catch (err) {
        reportError('Fetch favorites', err);
        setError(true);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [refreshFavorites, supabase, userId],
  );

  // Tabs stay mounted: reload on every visit, since favorites change on other screens.
  useFocusEffect(
    useCallback(() => {
      void fetchFavorites();
    }, [fetchFavorites]),
  );

  if (!supabase || !userId) {
    return (
      <SignInRequired title={t('favorites.title')} description={t('auth.signInToSeeFavorites')} />
    );
  }

  const formatDate = (date: string) =>
    new Intl.DateTimeFormat(i18n.resolvedLanguage || 'en', {
      month: 'short',
      day: 'numeric',
    }).format(new Date(date));

  const savedCount = favorites.filter((item) => favoriteIds.has(item.id)).length;

  const renderItem = ({ item }: { item: FavoriteListing }) => {
    const priceLabel = formatPrice(item.priceCents);
    const isFavorite = favoriteIds.has(item.id);
    return (
      <View style={{ paddingHorizontal: halfGap, paddingBottom: grid.gap }}>
        <ListingCard
          title={item.title}
          priceLabel={priceLabel}
          categoryLabel={item.categorySlug ? t(`categories.${item.categorySlug}`) : undefined}
          categoryIcon={getCategoryIcon(item.categorySlug)}
          areaLabel={
            item.areaSlug
              ? (areas.find((area) => area.slug === item.areaSlug)?.label ?? item.areaSlug)
              : undefined
          }
          dateLabel={formatDate(item.createdAt)}
          imageUrl={item.imageUrl}
          onPress={() => router.push(`/listing/${item.id}` as any)}
          accessibilityLabel={`${item.title}, ${priceLabel}`}
          isFavorite={isFavorite}
          onToggleFavorite={() => void toggleFavorite(item.id)}
          favoriteLabel={isFavorite ? t('listing.unfavorite') : t('listing.favorite')}
        />
      </View>
    );
  };

  const header = (
    <View style={[styles.header, { paddingHorizontal: halfGap }]}>
      <ThemedText variant="title">{t('favorites.title')}</ThemedText>
      {!loading && !error && favorites.length > 0 ? (
        <ThemedText variant="bodySmall" style={{ color: colors.textSecondary }}>
          {t('favorites.count', { count: savedCount })}
        </ThemedText>
      ) : null}
    </View>
  );

  const emptyState = (
    <View style={{ paddingHorizontal: halfGap }}>
      {loading ? (
        <LoadingState message={t('common.loading')} />
      ) : error ? (
        <ErrorState
          title={t('favorites.fetchError')}
          actionLabel={t('common.retry')}
          onAction={() => {
            setLoading(true);
            void fetchFavorites();
          }}
        />
      ) : (
        <EmptyState
          icon="heart-outline"
          title={t('favorites.empty.title')}
          description={t('favorites.empty.description')}
          actionLabel={t('common.browseListings')}
          onAction={() => router.navigate('/')}
        />
      )}
    </View>
  );

  return (
    <Screen fullBleed>
      <FlashList
        // A different column count needs a fresh layout.
        key={grid.columns}
        data={loading || error ? [] : favorites}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        extraData={favoriteIds}
        numColumns={grid.columns}
        ListHeaderComponent={header}
        ListEmptyComponent={emptyState}
        contentContainerStyle={{
          paddingHorizontal: grid.sidePadding - halfGap,
          paddingTop: spacing.three,
          paddingBottom: spacing.five,
        }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void fetchFavorites(true)} />
        }
      />
      <FloatingNotice message={favoriteToggleFailed ? t('favorites.toggleError') : null} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.half,
    marginBottom: spacing.three,
  },
});
