import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, FlatList, Platform, RefreshControl, StyleSheet, View } from 'react-native';

import { MyListingRow } from '@/components/my-listing-row';
import { Screen } from '@/components/screen';
import { SignInRequired } from '@/components/sign-in-required';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { ThemedText } from '@/components/themed-text';
import { useFormatPrice } from '@/hooks/use-format-price';
import { useAuth } from '@/lib/auth-provider';
import {
  toOwnListings,
  type OwnListing,
  type OwnListingRow,
  type StatusChange,
} from '@/lib/my-listings';
import { LISTING_IMAGES_BUCKET } from '@/lib/publish-listing';
import { useSupabase } from '@/lib/supabase';
import { radius, spacing, useTheme } from '@/theme/tokens';
import { reportError } from '@/lib/monitoring';

/** The owner's listings (all but deleted or removed by moderation) with quick status actions. */
export default function MyListingsScreen() {
  const supabase = useSupabase();
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const formatPrice = useFormatPrice();
  const { user } = useAuth();
  const userId = user?.id;
  const [listings, setListings] = useState<OwnListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchListings = useCallback(
    async (refresh = false) => {
      if (!supabase || !userId) return;
      if (refresh) setRefreshing(true);
      try {
        const { data, error } = await supabase
          .from('listings')
          .select(
            'id, title, price_cents, status, created_at, listing_images (storage_path, thumb_path, sort_order)',
          )
          .eq('user_id', userId)
          .not('status', 'in', '(removed,deleted)')
          .order('created_at', { ascending: false });
        if (error) throw error;
        setListings(
          toOwnListings(
            (data ?? []) as OwnListingRow[],
            (path) =>
              supabase.storage.from(LISTING_IMAGES_BUCKET).getPublicUrl(path).data.publicUrl,
          ),
        );
        setLoadError(false);
      } catch (err) {
        reportError('Fetch my listings', err);
        setLoadError(true);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [supabase, userId],
  );

  // Reload on every visit: listings change on "Publish", "Edit" and the listing screen.
  useFocusEffect(
    useCallback(() => {
      void fetchListings();
    }, [fetchListings]),
  );

  if (!supabase || !userId) {
    return (
      <SignInRequired
        title={t('profile.myListings')}
        description={t('auth.signInToSeeYourListings')}
      />
    );
  }

  const changeStatus = async (item: OwnListing, status: StatusChange | 'deleted') => {
    setBusyId(item.id);
    setActionError(null);
    const { error } = await supabase
      .from('listings')
      .update({ status })
      .eq('id', item.id)
      .eq('user_id', userId);
    setBusyId(null);
    if (error) {
      reportError('Update listing status', error);
      setActionError(t('listing.statusError'));
      return;
    }
    setListings((prev) =>
      status === 'deleted'
        ? prev.filter((listing) => listing.id !== item.id)
        : prev.map((listing) => (listing.id === item.id ? { ...listing, status } : listing)),
    );
  };

  // Soft delete: the listing is hidden, not erased (reports and chats keep their reference).
  const confirmDelete = (item: OwnListing) => {
    const message = t('listing.deleteConfirm');
    if (Platform.OS === 'web') {
      if (globalThis.confirm(message)) void changeStatus(item, 'deleted');
      return;
    }
    Alert.alert(message, item.title, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => void changeStatus(item, 'deleted'),
      },
    ]);
  };

  const formatDate = (date: string) =>
    new Intl.DateTimeFormat(i18n.resolvedLanguage || 'en', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(date));

  if (loading) {
    return (
      <Screen title={t('profile.myListings')}>
        <LoadingState message={t('common.loading')} />
      </Screen>
    );
  }

  if (loadError && listings.length === 0) {
    return (
      <Screen title={t('profile.myListings')}>
        <ErrorState
          title={t('myListings.fetchError')}
          actionLabel={t('common.retry')}
          onAction={() => {
            setLoading(true);
            void fetchListings();
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen title={t('profile.myListings')}>
      <FlatList
        data={listings}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <MyListingRow
            listing={item}
            priceLabel={formatPrice(item.priceCents)}
            dateLabel={formatDate(item.createdAt)}
            busy={busyId === item.id}
            onOpen={() => router.push(`/listing/${item.id}` as any)}
            onEdit={() => router.push(`/profile/edit/${item.id}` as any)}
            onChangeStatus={(status) => void changeStatus(item, status)}
            onDelete={() => confirmDelete(item)}
          />
        )}
        ListHeaderComponent={
          actionError ? (
            <View
              style={[styles.error, { borderColor: colors.error }]}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
            >
              <ThemedText style={{ color: colors.error }}>{actionError}</ThemedText>
            </View>
          ) : null
        }
        ListEmptyComponent={
          <EmptyState
            icon="pricetags-outline"
            title={t('myListings.empty.title')}
            description={t('myListings.empty.description')}
            actionLabel={t('publish.title')}
            onAction={() => router.navigate('/publish' as any)}
          />
        }
        contentContainerStyle={[styles.list, listings.length === 0 && styles.listEmpty]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void fetchListings(true)} />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.three, paddingBottom: spacing.five },
  listEmpty: { flexGrow: 1 },
  error: { borderWidth: 1, borderRadius: radius.md, padding: spacing.three },
});
