import { Ionicons } from '@expo/vector-icons';
import { FlashList } from '@shopify/flash-list';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { FloatingNotice } from '@/components/floating-notice';
import { ListingCard } from '@/components/listing-card';
import { Screen } from '@/components/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { ThemedText } from '@/components/themed-text';
import { SellerProfileHeader } from '@/features/seller-profile/components/seller-profile-header';
import { useSellerProfile } from '@/features/seller-profile/hooks/use-seller-profile';
import { areaLabel } from '@/hooks/use-areas';
import { getCategoryIcon } from '@/hooks/use-categories';
import { useFavoriteIds } from '@/hooks/use-favorite-ids';
import { useFormatDate } from '@/hooks/use-format-date';
import { useFormatPrice } from '@/hooks/use-format-price';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { useAuth } from '@/lib/auth-provider';
import { getHomeGrid } from '@/lib/home-grid';
import { reportHref } from '@/lib/reports';
import { signInHref } from '@/lib/return-to';
import { spacing, useTheme } from '@/theme/tokens';

type SellerCard = ReturnType<typeof useSellerProfile>['listings'][number];

/** Public seller profile: who they are, their rating and their active listings. */
export default function UserProfileScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const formatPrice = useFormatPrice();
  const formatDate = useFormatDate();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const viewerId = user?.id;
  const { width, mode, horizontalPadding, maxContentWidth } = useResponsiveLayout();
  const grid = getHomeGrid(width, mode, horizontalPadding, maxContentWidth);
  const halfGap = grid.gap / 2;

  const seller = useSellerProfile(id);
  const favorites = useFavoriteIds();
  const { refresh: refreshFavorites } = favorites;
  useEffect(() => {
    void refreshFavorites();
  }, [refreshFavorites]);

  if (seller.loading) {
    return (
      <Screen showBack>
        <LoadingState message={t('common.loading')} />
      </Screen>
    );
  }
  if (seller.failed || !seller.data) {
    return (
      <Screen showBack>
        {seller.failed ? (
          <ErrorState
            title={t('common.error')}
            actionLabel={t('common.retry')}
            onAction={seller.retry}
          />
        ) : (
          <EmptyState title={t('user.notFound')} description={t('user.notFoundDesc')} />
        )}
      </Screen>
    );
  }

  const toggleFavorite = (listingId: string) =>
    favorites.signedIn ? void favorites.toggle(listingId) : router.push(signInHref(`/user/${id}`));

  const renderItem = ({ item }: { item: SellerCard }) => {
    const price = formatPrice(item.priceCents);
    const isFavorite = favorites.ids.has(item.id);
    return (
      <View style={{ paddingHorizontal: halfGap, paddingBottom: grid.gap }}>
        <ListingCard
          title={item.title}
          priceLabel={price}
          categoryLabel={item.categorySlug ? t(`categories.${item.categorySlug}`) : undefined}
          categoryIcon={getCategoryIcon(item.categorySlug)}
          areaLabel={item.areaSlug ? areaLabel(t, item.areaSlug) : undefined}
          dateLabel={formatDate(item.createdAt)}
          imageUrl={item.coverUrl}
          onPress={() => router.push(`/listing/${item.id}`)}
          accessibilityLabel={t('listing.cardLabel', { title: item.title, price })}
          isFavorite={isFavorite}
          onToggleFavorite={() => toggleFavorite(item.id)}
          favoriteLabel={isFavorite ? t('listing.unfavorite') : t('listing.favorite')}
        />
      </View>
    );
  };

  // Anyone but the user themselves can report a profile (signing in first if needed).
  const reportLink =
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
    );

  return (
    <Screen fullBleed showBack>
      <FlashList
        key={grid.columns}
        data={seller.listings}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        extraData={favorites.ids}
        numColumns={grid.columns}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: halfGap }}>
            <SellerProfileHeader profile={seller.data.profile} reviews={seller.data.reviews} />
          </View>
        }
        ListEmptyComponent={
          <View style={{ paddingHorizontal: halfGap }}>
            <EmptyState title={t('user.noListings')} />
          </View>
        }
        ListFooterComponent={reportLink}
        contentContainerStyle={{
          paddingHorizontal: grid.sidePadding - halfGap,
          paddingTop: spacing.four,
          paddingBottom: spacing.five,
        }}
      />
      <FloatingNotice message={favorites.toggleFailed ? t('favorites.toggleError') : null} />
    </Screen>
  );
}

const styles = StyleSheet.create({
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
