import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedButton } from '@/components/themed-button';
import { ThemedText } from '@/components/themed-text';
import { LEGAL_CONTACT_EMAIL } from '@/constants/legal';
import type { ListingStatus, OwnerStatusChange } from '@/features/listing-detail/api';
import { detailStyles } from '@/features/listing-detail/components/styles';
import { radius, spacing, useTheme } from '@/theme/tokens';

type ListingOwnerPanelProps = {
  status: ListingStatus;
  viewsCount: number;
  busy: boolean;
  onSetStatus: (status: OwnerStatusChange) => void;
};

/** The owner's view: status, views and the status actions ("Edit" is the main action). */
export function ListingOwnerPanel({
  status,
  viewsCount,
  busy,
  onSetStatus,
}: ListingOwnerPanelProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  // Deleted listings and those removed by moderation cannot be changed (RLS refuses it).
  const locked = status === 'removed' || status === 'deleted';
  const actions: { status: OwnerStatusChange; label: string }[] =
    status === 'active'
      ? [
          { status: 'sold', label: t('listing.markSold') },
          { status: 'paused', label: t('listing.pause') },
        ]
      : [{ status: 'active', label: t('listing.reactivate') }];

  return (
    <View
      style={[detailStyles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <View style={styles.header}>
        <ThemedText variant="label">{t('listing.yourListing')}</ThemedText>
        <View
          style={[
            styles.badge,
            { backgroundColor: status === 'active' ? colors.primarySoft : colors.border },
          ]}
        >
          <ThemedText variant="label">{t(`listing.status.${status}`)}</ThemedText>
        </View>
      </View>
      <View style={styles.views}>
        <Ionicons name="eye-outline" size={16} color={colors.textSecondary} />
        <ThemedText variant="bodySmall">{t('listing.views', { count: viewsCount })}</ThemedText>
      </View>
      {locked ? (
        <ThemedText variant="bodySmall">
          {t(status === 'deleted' ? 'listing.deletedNotice' : 'listing.removedNotice', {
            email: LEGAL_CONTACT_EMAIL,
          })}
        </ThemedText>
      ) : (
        <View style={detailStyles.actionRow}>
          {actions.map((action) => (
            <View key={action.status} style={detailStyles.actionItem}>
              <ThemedButton
                title={action.label}
                onPress={() => onSetStatus(action.status)}
                disabled={busy}
                variant="outline"
                fullWidth
              />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.two,
  },
  badge: {
    paddingHorizontal: spacing.two,
    paddingVertical: spacing.half,
    borderRadius: radius.pill,
  },
  views: { flexDirection: 'row', alignItems: 'center', gap: spacing.one },
});
