import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, useWindowDimensions } from 'react-native';

import { FloatingNotice } from '@/components/floating-notice';
import { ListingGallery } from '@/components/listing-gallery';
import { SafetyTips } from '@/components/safety-tips';
import { Screen } from '@/components/screen';
import { SellerSummary } from '@/components/seller-summary';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { ThemedText } from '@/components/themed-text';
import { ListingAbout } from '@/features/listing-detail/components/listing-about';
import { ListingContactActions } from '@/features/listing-detail/components/listing-contact-actions';
import { ListingDetailLayout } from '@/features/listing-detail/components/listing-detail-layout';
import { ListingOwnerPanel } from '@/features/listing-detail/components/listing-owner-panel';
import { ListingSummary } from '@/features/listing-detail/components/listing-summary';
import { PublishedNotice } from '@/features/listing-detail/components/published-notice';
import { detailStyles } from '@/features/listing-detail/components/styles';
import { useListingActions } from '@/features/listing-detail/hooks/use-listing-actions';
import { useListingDetail } from '@/features/listing-detail/hooks/use-listing-detail';
import { useSellerContact } from '@/features/listing-detail/hooks/use-seller-contact';
import { areaLabel } from '@/hooks/use-areas';
import { useFavoriteIds } from '@/hooks/use-favorite-ids';
import { useFormatDate } from '@/hooks/use-format-date';
import { useFormatPrice } from '@/hooks/use-format-price';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { useAuth } from '@/lib/auth-provider';
import { getCenteredSidePadding } from '@/lib/home-grid';
import { spacing, useTheme } from '@/theme/tokens';

const DESKTOP_GALLERY_MAX_HEIGHT = 560;
/** On phones the photo takes at most this share of the screen height. */
const MOBILE_GALLERY_HEIGHT_RATIO = 0.45;

export default function ListingDetailScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { user } = useAuth();
  const formatPrice = useFormatPrice();
  const formatDate = useFormatDate();
  // `published=1` is set by the publish screen right after creating the listing.
  const { id, published } = useLocalSearchParams<{ id: string; published?: string }>();
  const listingId = String(id);
  const [publishedNoticeHidden, setPublishedNoticeHidden] = useState(false);
  const { width, isDesktop, horizontalPadding, maxContentWidth } = useResponsiveLayout();
  const { height: windowHeight } = useWindowDimensions();

  const detail = useListingDetail(id);
  const listing = detail.data?.listing;
  const favorites = useFavoriteIds();
  const { refresh: refreshFavorites } = favorites;
  useEffect(() => {
    void refreshFavorites();
  }, [refreshFavorites]);
  const whatsappDigits = useSellerContact(id, listing?.user_id, user?.id);
  const actions = useListingActions(listingId, {
    listing,
    viewerId: user?.id,
    whatsappDigits,
    signedIn: favorites.signedIn,
    toggleFavorite: favorites.toggle,
    changeStatus: detail.changeStatus,
  });

  if (detail.loading) {
    return (
      <Screen showBack>
        <LoadingState message={t('common.loading')} />
      </Screen>
    );
  }
  if (detail.failed) {
    return (
      <Screen showBack>
        <ErrorState
          title={t('listing.fetchError')}
          actionLabel={t('common.retry')}
          onAction={detail.retry}
        />
      </Screen>
    );
  }
  if (!listing) {
    return (
      <Screen showBack>
        <EmptyState title={t('listing.notFound')} description={t('listing.notFoundDesc')} />
      </Screen>
    );
  }

  const isOwner = listing.user_id === user?.id;
  const locked = listing.status === 'removed' || listing.status === 'deleted';
  const areaName = listing.areas ? areaLabel(t, listing.areas.slug) : undefined;
  const meta = [areaName, formatDate(listing.created_at)].filter(Boolean).join(' · ');
  const sidePadding = getCenteredSidePadding(width, horizontalPadding, maxContentWidth);
  const galleryMaxHeight = isDesktop
    ? DESKTOP_GALLERY_MAX_HEIGHT
    : Math.round(windowHeight * MOBILE_GALLERY_HEIGHT_RATIO);

  const gallery = (
    <ListingGallery images={detail.images} title={listing.title} maxHeight={galleryMaxHeight} />
  );
  const summary = (
    <ListingSummary
      title={listing.title}
      priceLabel={formatPrice(listing.price_cents)}
      meta={meta}
      isFavorite={favorites.ids.has(listingId)}
      shareNotice={actions.shareNotice}
      onShare={actions.share}
      onToggleFavorite={actions.toggleFavorite}
    />
  );
  // The owner of a deleted or removed listing has no main action.
  const contactActions =
    isOwner && locked ? null : (
      <ListingContactActions
        listingId={listingId}
        isOwner={isOwner}
        locked={locked}
        busy={actions.busy || detail.changingStatus}
        whatsappDigits={whatsappDigits}
        onChat={actions.openChat}
        onWhatsApp={actions.openWhatsApp}
      />
    );
  const actionError = actions.actionError ? (
    <ThemedText
      variant="bodySmall"
      accessibilityLiveRegion="polite"
      style={{ color: colors.error }}
    >
      {actions.actionError}
    </ThemedText>
  ) : null;
  const ownerPanel = isOwner ? (
    <ListingOwnerPanel
      status={listing.status}
      viewsCount={listing.views_count ?? 0}
      busy={actions.busy}
      onSetStatus={actions.setStatus}
    />
  ) : null;
  const seller = (
    <SellerSummary
      profile={listing.profiles}
      label={t('listing.sellerInfo')}
      onPress={() => router.push(`/user/${listing.user_id}`)}
    />
  );
  const reportLink = isOwner ? null : (
    <Pressable
      onPress={actions.report}
      accessibilityRole="button"
      style={({ pressed }) => [styles.reportLink, pressed && detailStyles.pressed]}
    >
      <Ionicons name="flag-outline" size={16} color={colors.textSecondary} />
      <ThemedText variant="bodySmall">{t('listing.report')}</ThemedText>
    </Pressable>
  );
  return (
    <Screen fullBleed showBack>
      <ListingDetailLayout
        isDesktop={isDesktop}
        sidePadding={sidePadding}
        notice={
          published === '1' && !publishedNoticeHidden ? (
            <PublishedNotice onClose={() => setPublishedNoticeHidden(true)} />
          ) : null
        }
        gallery={gallery}
        summary={summary}
        contactActions={contactActions}
        actionError={actionError}
        safetyTips={isOwner ? null : <SafetyTips />}
        ownerPanel={ownerPanel}
        seller={seller}
        about={<ListingAbout listing={listing} />}
        reportLink={reportLink}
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
  },
});
