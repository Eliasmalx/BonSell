import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, FlatList, Platform, RefreshControl, StyleSheet, View } from 'react-native';

import { MyListingRow } from '@/components/my-listing-row';
import { Screen } from '@/components/screen';
import { SignInRequired } from '@/components/sign-in-required';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { ThemedText } from '@/components/themed-text';
import { useMyListings } from '@/features/my-listings/hooks/use-my-listings';
import { useFormatDate } from '@/hooks/use-format-date';
import { useFormatPrice } from '@/hooks/use-format-price';
import { useAuth } from '@/lib/auth-provider';
import type { OwnListing } from '@/lib/my-listings';
import { radius, spacing, useTheme } from '@/theme/tokens';

/** The owner's listings (all but deleted or removed by moderation) with quick status actions. */
export default function MyListingsScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const formatPrice = useFormatPrice();
  const formatDate = useFormatDate({ withYear: true });
  const { user } = useAuth();
  const mine = useMyListings(user?.id);

  if (!user) {
    return (
      <SignInRequired
        title={t('profile.myListings')}
        description={t('auth.signInToSeeYourListings')}
      />
    );
  }

  // Soft delete: the listing is hidden, not erased (reports and chats keep their reference).
  const confirmDelete = (item: OwnListing) => {
    const message = t('listing.deleteConfirm');
    // Native Alert does nothing on the web (themed dialogs: roadmap 3.1).
    if (Platform.OS === 'web') {
      if (globalThis.confirm(message)) mine.changeStatus(item.id, 'deleted');
      return;
    }
    Alert.alert(message, item.title, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => mine.changeStatus(item.id, 'deleted'),
      },
    ]);
  };

  if (mine.loading) {
    return (
      <Screen title={t('profile.myListings')}>
        <LoadingState message={t('common.loading')} />
      </Screen>
    );
  }

  if (mine.failed) {
    return (
      <Screen title={t('profile.myListings')}>
        <ErrorState
          title={t('myListings.fetchError')}
          actionLabel={t('common.retry')}
          onAction={mine.retry}
        />
      </Screen>
    );
  }

  return (
    <Screen title={t('profile.myListings')}>
      <FlatList
        data={mine.listings}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <MyListingRow
            listing={item}
            priceLabel={formatPrice(item.priceCents)}
            dateLabel={formatDate(item.createdAt)}
            busy={mine.busyId === item.id}
            onOpen={() => router.push(`/listing/${item.id}`)}
            onEdit={() => router.push(`/profile/edit/${item.id}`)}
            onChangeStatus={(status) => mine.changeStatus(item.id, status)}
            onDelete={() => confirmDelete(item)}
          />
        )}
        ListHeaderComponent={
          mine.statusFailed ? (
            <View
              style={[styles.error, { borderColor: colors.error }]}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
            >
              <ThemedText style={{ color: colors.error }}>{t('listing.statusError')}</ThemedText>
            </View>
          ) : null
        }
        ListEmptyComponent={
          <EmptyState
            icon="pricetags-outline"
            title={t('myListings.empty.title')}
            description={t('myListings.empty.description')}
            actionLabel={t('publish.title')}
            onAction={() => router.navigate('/publish')}
          />
        }
        contentContainerStyle={[styles.list, mine.listings.length === 0 && styles.listEmpty]}
        refreshControl={
          <RefreshControl refreshing={mine.refreshing} onRefresh={() => void mine.refresh()} />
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
