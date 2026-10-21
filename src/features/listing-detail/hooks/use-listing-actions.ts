import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Platform, Share } from 'react-native';

import type { ListingDetail, OwnerStatusChange } from '@/features/listing-detail/api';
import { useFormatPrice } from '@/hooks/use-format-price';
import { buildWhatsAppUrl, findOrCreateConversation } from '@/lib/listing-contact';
import { reportError } from '@/lib/monitoring';
import { getRateLimit, rateLimitMessage } from '@/lib/rate-limits';
import { signInHref } from '@/lib/return-to';
import { listingShareMessage, listingShareUrl } from '@/lib/share';
import { useSupabase } from '@/lib/supabase';

type Options = {
  listing: ListingDetail | null | undefined;
  viewerId: string | undefined;
  whatsappDigits: string | null;
  signedIn: boolean;
  toggleFavorite: (listingId: string) => Promise<void>;
  changeStatus: (input: { userId: string; status: OwnerStatusChange }) => Promise<void>;
};

/** What a visitor or the owner can do on the listing detail, with its feedback. */
export function useListingActions(listingId: string, options: Options) {
  const { listing, viewerId, whatsappDigits, signedIn, toggleFavorite, changeStatus } = options;
  const supabase = useSupabase();
  const { t } = useTranslation();
  const formatPrice = useFormatPrice();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [shareNotice, setShareNotice] = useState<string | null>(null);

  const goToSignIn = () => router.push(signInHref(`/listing/${listingId}`));

  const openChat = async () => {
    if (!listing || !supabase) return;
    if (!viewerId) return goToSignIn();
    setBusy(true);
    setActionError(null);
    try {
      const conversationId = await findOrCreateConversation(supabase, {
        listingId,
        buyerId: viewerId,
        sellerId: listing.user_id,
      });
      router.push(`/chat/${conversationId}`);
    } catch (error) {
      reportError('Open chat', error);
      const limit = getRateLimit(error);
      const message = limit ? rateLimitMessage(limit) : null;
      setActionError(message ? t(message.key, message.values) : t('listing.chatError'));
    } finally {
      setBusy(false);
    }
  };

  const openWhatsApp = () => {
    if (!whatsappDigits || !listing) return;
    const text = t('listing.whatsappMessage', { title: listing.title });
    void Linking.openURL(buildWhatsAppUrl(whatsappDigits, text));
  };

  // Owners manage visibility through `status` (there is no hard delete).
  const setStatus = async (status: OwnerStatusChange) => {
    if (!viewerId) return;
    setBusy(true);
    setActionError(null);
    try {
      await changeStatus({ userId: viewerId, status });
    } catch (error) {
      reportError('Update listing status', error);
      setActionError(t('listing.statusError'));
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    if (!listing) return;
    setShareNotice(null);
    const url = listingShareUrl(listingId, {
      webOrigin: Platform.OS === 'web' ? globalThis.location?.origin : null,
      publicWebUrl: process.env.EXPO_PUBLIC_WEB_URL,
    });
    const priceLabel = formatPrice(listing.price_cents);
    const appName = t('common.appName');
    const message = listingShareMessage({ title: listing.title, priceLabel, appName }, url);
    try {
      await Share.share({ title: listing.title, message, ...(url ? { url } : {}) });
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

  const report = () => (viewerId ? router.push(`/report/${listingId}`) : goToSignIn());

  const toggleFavoriteOrSignIn = () => (signedIn ? void toggleFavorite(listingId) : goToSignIn());

  return {
    busy,
    actionError,
    shareNotice,
    openChat: () => void openChat(),
    openWhatsApp,
    setStatus: (status: OwnerStatusChange) => void setStatus(status),
    share: () => void share(),
    report,
    toggleFavorite: toggleFavoriteOrSignIn,
  };
}
