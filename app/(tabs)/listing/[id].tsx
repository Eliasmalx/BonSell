import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type ViewStyle,
} from 'react-native';

import { FloatingNotice } from '@/components/floating-notice';
import { ListingGallery } from '@/components/listing-gallery';
import { SafetyTips } from '@/components/safety-tips';
import { Screen } from '@/components/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { ThemedButton } from '@/components/themed-button';
import {
  PUBLIC_PROFILE_FIELDS,
  SellerSummary,
  type PublicProfile,
} from '@/components/seller-summary';
import { ThemedText } from '@/components/themed-text';
import { LEGAL_CONTACT_EMAIL } from '@/constants/legal';
import { getCategoryIcon } from '@/hooks/use-categories';
import { useFavoriteIds } from '@/hooks/use-favorite-ids';
import { useFormatPrice } from '@/hooks/use-format-price';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { useAuth } from '@/lib/auth-provider';
import { getCenteredSidePadding } from '@/lib/home-grid';
import {
  buildWhatsAppUrl,
  fetchSellerWhatsApp,
  findOrCreateConversation,
} from '@/lib/listing-contact';
import { getRateLimit, rateLimitMessage } from '@/lib/rate-limits';
import { signInHref } from '@/lib/return-to';
import { listingShareMessage, listingShareUrl } from '@/lib/share';
import { useSupabase } from '@/lib/supabase';
import { fontFamily, radius, spacing, typeScale, useTheme } from '@/theme/tokens';
import { reportError } from '@/lib/monitoring';
import { areaLabel } from '@/hooks/use-areas';

/** listings.condition values -> publish.conditions.* i18n keys. */
const CONDITION_KEYS: Record<string, string> = {
  new: 'new',
  like_new: 'likeNew',
  good: 'good',
  fair: 'fair',
  poor: 'poor',
};

const DESKTOP_GALLERY_MAX_HEIGHT = 560;
/** On phones the photo takes at most this share of the screen height. */
const MOBILE_GALLERY_HEIGHT_RATIO = 0.45;
const SIDEBAR_GAP = spacing.five;

// Web only: keeps the desktop sidebar in view while the page scrolls.
const stickySidebar = (Platform.OS === 'web'
  ? { position: 'sticky', top: spacing.three }
  : null) as unknown as ViewStyle | null;

type IconName = ComponentProps<typeof Ionicons>['name'];
type ListingStatus = 'active' | 'paused' | 'sold';

/** The columns this screen selects from `listings`, with its joins. */
type ListingDetail = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  price_cents: number;
  status: ListingStatus | 'expired' | 'removed' | 'deleted';
  condition: string | null;
  is_negotiable: boolean;
  views_count: number | null;
  created_at: string;
  categories: { slug: string; sort_order: number } | null;
  areas: { slug: string; sort_order: number } | null;
  profiles: PublicProfile | null;
};

export default function ListingDetailScreen() {
  const supabase = useSupabase();
  const { t, i18n } = useTranslation();
  const formatPrice = useFormatPrice();
  const { colors } = useTheme();
  const { user } = useAuth();
  // `published=1` is set by the publish screen right after creating the listing.
  const { id, published } = useLocalSearchParams<{ id: string; published?: string }>();
  const [publishedNoticeHidden, setPublishedNoticeHidden] = useState(false);
  const { width, isDesktop, horizontalPadding, maxContentWidth } = useResponsiveLayout();
  const { height: windowHeight } = useWindowDimensions();
  const {
    ids: favoriteIds,
    refresh: refreshFavorites,
    toggle: toggleFavorite,
    toggleFailed: favoriteToggleFailed,
    signedIn,
  } = useFavoriteIds();
  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  /** Seller's WhatsApp digits for a given listing+viewer; null hides the button. */
  const [contact, setContact] = useState<{ key: string; digits: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [shareNotice, setShareNotice] = useState<string | null>(null);

  // Reloaded on every focus (e.g. back from "Edit"); the spinner only shows
  // when there is nothing of this listing on screen yet.
  const shownListingId = useRef<string | null>(null);
  const fetchListing = useCallback(async () => {
    if (!supabase || !id) return;
    if (shownListingId.current !== id) setLoading(true);
    setError(null);
    try {
      const { data: listingData, error: listingError } = await supabase
        .from('listings')
        .select(
          `
            *,
            categories (slug, sort_order),
            areas (slug, sort_order),
            profiles!listings_user_id_fkey (${PUBLIC_PROFILE_FIELDS})
          `,
        )
        .eq('id', id)
        .maybeSingle();

      if (listingError) throw listingError;
      // No row: it does not exist or is no longer public (not an error).
      if (!listingData) {
        setListing(null);
        shownListingId.current = null;
        return;
      }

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

      setListing(listingData as unknown as ListingDetail);
      setImages(imageUrls);
      shownListingId.current = String(id);
    } catch (err) {
      reportError('Fetch listing', err);
      // A failed background reload keeps the listing already on screen.
      if (shownListingId.current !== id) setError(t('listing.fetchError'));
    } finally {
      setLoading(false);
    }
  }, [supabase, id, t]);
  useFocusEffect(
    useCallback(() => {
      void fetchListing();
    }, [fetchListing]),
  );

  useEffect(() => {
    void refreshFavorites();
  }, [refreshFavorites]);

  // Only signed-in non-owners can see a seller's contact (enforced by the RPC).
  const sellerId: string | undefined = listing?.user_id;
  const viewerId = user?.id;

  // One view per visit of this screen (not per refocus), only from signed-in
  // visitors (anon cannot call the RPC) and never from the seller (the database
  // ignores the owner too).
  const countedViewFor = useRef<string | null>(null);
  useEffect(() => {
    if (!supabase || !id || !sellerId || !viewerId || viewerId === sellerId) return;
    if (countedViewFor.current === String(id)) return;
    countedViewFor.current = String(id);
    void supabase.rpc('increment_listing_views', { p_listing: id });
  }, [supabase, id, sellerId, viewerId]);
  const contactKey = `${id}:${viewerId}`;
  useEffect(() => {
    if (!supabase || !id || !sellerId || !viewerId || viewerId === sellerId) return;
    let active = true;
    void fetchSellerWhatsApp(supabase, String(id)).then((digits) => {
      if (active) setContact({ key: contactKey, digits });
    });
    return () => {
      active = false;
    };
  }, [supabase, id, sellerId, viewerId, contactKey]);
  // Ignore a result fetched for another listing or user.
  const whatsappDigits =
    viewerId && viewerId !== sellerId && contact?.key === contactKey ? contact.digits : null;

  if (!supabase) {
    return null;
  }

  const goToSignIn = () => router.push(signInHref(`/listing/${id}`));

  const handleToggleFavorite = () => {
    if (!signedIn) {
      goToSignIn();
      return;
    }
    void toggleFavorite(String(id));
  };

  const handleChat = async () => {
    if (!listing) return;
    if (!user) {
      goToSignIn();
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      const conversationId = await findOrCreateConversation(supabase, {
        listingId: String(id),
        buyerId: user.id,
        sellerId: listing.user_id,
      });
      router.push(`/chat/${conversationId}`);
    } catch (err) {
      reportError('Open chat', err);
      const limit = getRateLimit(err);
      if (limit) {
        const { key, values } = rateLimitMessage(limit);
        setActionError(t(key, values));
      } else {
        setActionError(t('listing.chatError'));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleWhatsApp = () => {
    if (!whatsappDigits || !listing) return;
    void Linking.openURL(
      buildWhatsAppUrl(whatsappDigits, t('listing.whatsappMessage', { title: listing.title })),
    );
  };

  // Owners manage visibility through `status` (there is no hard delete).
  const handleStatus = async (status: ListingStatus) => {
    if (!user || !listing) return;
    setBusy(true);
    setActionError(null);
    const { error: statusError } = await supabase
      .from('listings')
      .update({ status })
      .eq('id', id)
      .eq('user_id', user.id);
    if (statusError) {
      setActionError(t('listing.statusError'));
    } else {
      setListing((current) => (current ? { ...current, status } : current));
    }
    setBusy(false);
  };

  const handleShare = async () => {
    if (!listing) return;
    setShareNotice(null);
    const url = listingShareUrl(String(id), {
      webOrigin: Platform.OS === 'web' ? globalThis.location?.origin : null,
      publicWebUrl: process.env.EXPO_PUBLIC_WEB_URL,
    });
    const message = listingShareMessage(
      {
        title: listing.title,
        priceLabel: formatPrice(listing.price_cents),
        appName: t('common.appName'),
      },
      url,
    );
    try {
      await Share.share(
        url ? { title: listing.title, message, url } : { title: listing.title, message },
      );
    } catch {
      // Browsers without the Web Share API: copy the link instead.
      try {
        await globalThis.navigator?.clipboard?.writeText(url ?? message);
        setShareNotice(t('listing.linkCopied'));
      } catch {
        setShareNotice(t('listing.shareError'));
      }
    }
  };

  const handleReport = () => {
    if (!user) {
      goToSignIn();
      return;
    }
    router.push(`/report/${id}`);
  };

  if (loading) {
    return (
      <Screen showBack>
        <LoadingState message={t('common.loading')} />
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen showBack>
        <ErrorState
          title={error}
          actionLabel={t('common.retry')}
          onAction={() => void fetchListing()}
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

  const locale = i18n.resolvedLanguage || 'en';
  const isOwner = listing.user_id === user?.id;
  const isFavorite = favoriteIds.has(String(id));
  const categorySlug = listing.categories ? String(listing.categories.slug) : undefined;
  const areaSlug = listing.areas ? String(listing.areas.slug) : undefined;
  const areaName = areaSlug ? areaLabel(t, areaSlug) : undefined;
  const conditionKey = listing.condition ? CONDITION_KEYS[listing.condition] : undefined;
  const publishedOn = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(
    new Date(listing.created_at),
  );
  const meta = [areaName, publishedOn].filter(Boolean).join(' · ');
  const sidePadding = getCenteredSidePadding(width, horizontalPadding, maxContentWidth);
  const galleryMaxHeight = isDesktop
    ? DESKTOP_GALLERY_MAX_HEIGHT
    : Math.round(windowHeight * MOBILE_GALLERY_HEIGHT_RATIO);

  const status: ListingStatus | 'expired' | 'removed' | 'deleted' = listing.status;
  // Deleted listings and those removed by moderation stay visible to their owner
  // but cannot be edited or reactivated (RLS refuses it).
  const removed = status === 'removed' || status === 'deleted';

  const actions = isOwner ? (
    removed ? null : (
      <ThemedButton
        title={t('listing.edit')}
        onPress={() => router.push(`/profile/edit/${id}`)}
        fullWidth
        icon={<Ionicons name="create-outline" size={20} color={colors.primaryContrast} />}
      />
    )
  ) : (
    <View style={styles.actionRow}>
      <View style={styles.actionItem}>
        <ThemedButton
          title={t('listing.chat')}
          onPress={handleChat}
          disabled={busy}
          fullWidth
          icon={<Ionicons name="chatbubbles-outline" size={20} color={colors.primaryContrast} />}
        />
      </View>
      {whatsappDigits ? (
        <View style={styles.actionItem}>
          <ThemedButton
            title={t('listing.whatsapp')}
            onPress={handleWhatsApp}
            variant="outline"
            fullWidth
            icon={<Ionicons name="logo-whatsapp" size={20} color={colors.primary} />}
          />
        </View>
      ) : null}
    </View>
  );

  // Status controls for the owner; "Edit" stays the main action.
  const ownerPanel = isOwner ? (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.ownerHeader}>
        <ThemedText variant="label">{t('listing.yourListing')}</ThemedText>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: status === 'active' ? colors.primarySoft : colors.border },
          ]}
        >
          <ThemedText variant="label">{t(`listing.status.${status}`)}</ThemedText>
        </View>
      </View>
      <View style={styles.viewsRow}>
        <Ionicons name="eye-outline" size={16} color={colors.textSecondary} />
        <ThemedText variant="bodySmall">
          {t('listing.views', { count: listing.views_count ?? 0 })}
        </ThemedText>
      </View>
      {removed ? (
        <ThemedText variant="bodySmall">
          {t(status === 'deleted' ? 'listing.deletedNotice' : 'listing.removedNotice', {
            email: LEGAL_CONTACT_EMAIL,
          })}
        </ThemedText>
      ) : (
        <View style={styles.actionRow}>
          {status === 'active' ? (
            <>
              <View style={styles.actionItem}>
                <ThemedButton
                  title={t('listing.markSold')}
                  onPress={() => void handleStatus('sold')}
                  disabled={busy}
                  variant="outline"
                  fullWidth
                />
              </View>
              <View style={styles.actionItem}>
                <ThemedButton
                  title={t('listing.pause')}
                  onPress={() => void handleStatus('paused')}
                  disabled={busy}
                  variant="outline"
                  fullWidth
                />
              </View>
            </>
          ) : (
            <View style={styles.actionItem}>
              <ThemedButton
                title={t('listing.reactivate')}
                onPress={() => void handleStatus('active')}
                disabled={busy}
                variant="outline"
                fullWidth
              />
            </View>
          )}
        </View>
      )}
    </View>
  ) : null;

  const actionErrorText = actionError ? (
    <ThemedText
      variant="bodySmall"
      accessibilityLiveRegion="polite"
      style={{ color: colors.error }}
    >
      {actionError}
    </ThemedText>
  ) : null;

  const summary = (
    <View style={styles.summary}>
      <View style={styles.priceRow}>
        <Text style={[styles.price, { color: colors.primary }]}>
          {formatPrice(listing.price_cents)}
        </Text>
        <View style={styles.iconActions}>
          <Pressable
            onPress={() => void handleShare()}
            accessibilityRole="button"
            accessibilityLabel={t('listing.share')}
            style={({ pressed }) => [
              styles.favorite,
              { borderColor: colors.border, backgroundColor: colors.surface },
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="share-social-outline" size={22} color={colors.text} />
          </Pressable>
          <Pressable
            onPress={handleToggleFavorite}
            accessibilityRole="button"
            accessibilityLabel={isFavorite ? t('listing.unfavorite') : t('listing.favorite')}
            accessibilityState={{ selected: isFavorite }}
            style={({ pressed }) => [
              styles.favorite,
              { borderColor: colors.border, backgroundColor: colors.surface },
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={22}
              color={isFavorite ? colors.accent : colors.text}
            />
          </Pressable>
        </View>
      </View>
      {shareNotice ? (
        <ThemedText variant="bodySmall" accessibilityLiveRegion="polite">
          {shareNotice}
        </ThemedText>
      ) : null}
      <ThemedText variant="h2">{listing.title}</ThemedText>
      {meta ? (
        <View style={styles.metaRow}>
          <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
          <ThemedText variant="bodySmall">{meta}</ThemedText>
        </View>
      ) : null}
    </View>
  );

  const seller = (
    <SellerSummary
      profile={listing.profiles}
      label={t('listing.sellerInfo')}
      onPress={() => router.push(`/user/${listing.user_id}`)}
    />
  );

  const description = (
    <View style={styles.section}>
      <ThemedText variant="h3">{t('listing.description')}</ThemedText>
      <ThemedText>{listing.description || t('listing.noDescription')}</ThemedText>
    </View>
  );

  const details = (
    <View style={styles.section}>
      <ThemedText variant="h3">{t('listing.details')}</ThemedText>
      <View style={[styles.detailsList, { borderColor: colors.border }]}>
        {categorySlug ? (
          <DetailRow
            icon={getCategoryIcon(categorySlug)}
            label={t('publish.categoryLabel')}
            value={t(`categories.${categorySlug}`)}
          />
        ) : null}
        {areaName ? (
          <DetailRow icon="location-outline" label={t('publish.areaLabel')} value={areaName} />
        ) : null}
        {conditionKey ? (
          <DetailRow
            icon="sparkles-outline"
            label={t('publish.conditionLabel')}
            value={t(`publish.conditions.${conditionKey}`)}
          />
        ) : null}
        {listing.is_negotiable ? (
          <DetailRow
            icon="pricetag-outline"
            label={t('publish.priceLabel')}
            value={t('listing.negotiable')}
          />
        ) : null}
      </View>
    </View>
  );

  const reportLink = isOwner ? null : (
    <Pressable
      onPress={handleReport}
      accessibilityRole="button"
      style={({ pressed }) => [styles.reportLink, pressed && styles.pressed]}
    >
      <Ionicons name="flag-outline" size={16} color={colors.textSecondary} />
      <ThemedText variant="bodySmall">{t('listing.report')}</ThemedText>
    </Pressable>
  );

  // Shown to buyers before they get in touch.
  const safetyTips = isOwner ? null : <SafetyTips />;

  const publishedNotice =
    published === '1' && !publishedNoticeHidden ? (
      <View
        style={[styles.notice, { backgroundColor: colors.primarySoft }]}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
      >
        <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
        <ThemedText style={[styles.noticeText, { color: colors.text }]}>
          {t('publish.created')}
        </ThemedText>
        <Pressable
          onPress={() => setPublishedNoticeHidden(true)}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          style={styles.noticeClose}
        >
          <Ionicons name="close" size={20} color={colors.textSecondary} />
        </Pressable>
      </View>
    ) : null;

  return (
    <Screen fullBleed showBack>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: sidePadding }]}
      >
        {publishedNotice}
        {isDesktop ? (
          <View style={styles.columns}>
            <View style={styles.mainColumn}>
              <ListingGallery images={images} title={listing.title} maxHeight={galleryMaxHeight} />
              {description}
              {details}
            </View>
            <View style={[styles.sideColumn, stickySidebar]}>
              <View
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                {summary}
                {actions}
                {actionErrorText}
                {reportLink}
              </View>
              {safetyTips}
              {ownerPanel}
              {seller}
            </View>
          </View>
        ) : (
          <View style={styles.stack}>
            <ListingGallery images={images} title={listing.title} maxHeight={galleryMaxHeight} />
            {summary}
            {actionErrorText}
            {safetyTips}
            {ownerPanel}
            {seller}
            {description}
            {details}
            {reportLink}
          </View>
        )}
      </ScrollView>
      {isDesktop || !actions ? null : (
        // Contact actions stay reachable while scrolling on phones and tablets.
        <View
          style={[
            styles.actionBar,
            {
              paddingHorizontal: sidePadding,
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
            },
          ]}
        >
          {actions}
        </View>
      )}
      <FloatingNotice message={favoriteToggleFailed ? t('favorites.toggleError') : null} />
    </Screen>
  );
}

function DetailRow({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.detailRow}>
      <Ionicons name={icon} size={18} color={colors.primary} />
      <ThemedText variant="bodySmall" style={styles.detailLabel}>
        {label}
      </ThemedText>
      <ThemedText style={styles.detailValue}>{value}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.two,
    paddingLeft: spacing.three,
    borderRadius: radius.md,
    marginBottom: spacing.three,
  },
  noticeText: { flex: 1, paddingVertical: spacing.two },
  noticeClose: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.8 },
  scrollContent: { paddingTop: spacing.three, paddingBottom: spacing.five },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: SIDEBAR_GAP },
  mainColumn: { flex: 3, minWidth: 0, gap: spacing.four },
  sideColumn: { flex: 2, minWidth: 0, gap: spacing.three },
  stack: { gap: spacing.four },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.four, gap: spacing.three },
  summary: { gap: spacing.two },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.two,
  },
  price: {
    ...typeScale.priceLarge,
    flexShrink: 1,
  },
  iconActions: { flexDirection: 'row', gap: spacing.two },
  viewsRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.one },
  favorite: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.one },
  section: { gap: spacing.two },
  detailsList: { borderTopWidth: 1 },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.two,
    paddingVertical: spacing.two,
    minHeight: 44,
  },
  detailLabel: { flex: 1 },
  detailValue: { flexShrink: 1, textAlign: 'right', fontFamily: fontFamily.medium },
  reportLink: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: spacing.one,
    minHeight: 44,
    paddingHorizontal: spacing.two,
  },
  actionBar: { borderTopWidth: 1, paddingVertical: spacing.three },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.two },
  // Buttons share the row and wrap (e.g. long Dutch labels) instead of shrinking.
  actionItem: { flexGrow: 1, flexBasis: 140 },
  ownerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.two,
  },
  statusBadge: {
    paddingHorizontal: spacing.two,
    paddingVertical: spacing.half,
    borderRadius: radius.pill,
  },
});
