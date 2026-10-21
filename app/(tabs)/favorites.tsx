import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { FloatingNotice } from '@/components/floating-notice';
import { ListingCard } from '@/components/listing-card';
import { Screen } from '@/components/screen';
import { SignInRequired } from '@/components/sign-in-required';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { ThemedText } from '@/components/themed-text';
import { getCategoryIcon } from '@/hooks/use-categories';
import { useFavoriteIds } from '@/hooks/use-favorite-ids';
import { useFormatPrice } from '@/hooks/use-format-price';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { useFavoriteListings } from '@/features/favorites/hooks/use-favorite-listings';
import { useAuth } from '@/lib/auth-provider';
import type { FavoriteListing } from '@/lib/favorites';
import { getHomeGrid } from '@/lib/home-grid';
import { spacing, useTheme } from '@/theme/tokens';
import { useFormatDate } from '@/hooks/use-format-date';
import { areaLabel } from '@/hooks/use-areas';

/**
 * The signed-in user's saved listings as a grid. Unsaving keeps the card (with
 * an empty heart) so it can be undone; the list is rebuilt on the next visit.
 */
export default function FavoritesScreen() {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const { colors } = useTheme();
  const formatPrice = useFormatPrice();
  const { user } = useAuth();
  const userId = user?.id;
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
  const saved = useFavoriteListings(userId, refreshFavorites);
  const { favorites, loading } = saved;
  const error = saved.failed;

  if (!userId) {
    return (
      <SignInRequired title={t('favorites.title')} description={t('auth.signInToSeeFavorites')} />
    );
  }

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
          areaLabel={item.areaSlug ? areaLabel(t, item.areaSlug) : undefined}
          dateLabel={formatDate(item.createdAt)}
          imageUrl={item.imageUrl}
          onPress={() => router.push(`/listing/${item.id}`)}
          accessibilityLabel={t('listing.cardLabel', { title: item.title, price: priceLabel })}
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
          onAction={saved.retry}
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
          <RefreshControl refreshing={saved.refreshing} onRefresh={() => void saved.refresh()} />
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
