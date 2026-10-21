import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { RatingSummary } from '@/components/rating-summary';
import { useProfileFacts } from '@/components/seller-summary';
import { ThemedText } from '@/components/themed-text';
import { UserAvatar } from '@/components/user-avatar';
import { fontFamily, spacing, useTheme } from '@/theme/tokens';
import type { PublicProfile } from '@/lib/public-profile';

type ChatHeaderProps = {
  /** The other participant (buyer or seller). */
  person: PublicProfile | null | undefined;
  listingTitle?: string | null;
  onOpenProfile: () => void;
  onOpenListing: () => void;
  /** Report the other person; hidden when not given. */
  onReport?: () => void;
};

/** Who you are talking to (tap: their profile) and about which listing (tap: the listing). */
export function ChatHeader({
  person,
  listingTitle,
  onOpenProfile,
  onOpenListing,
  onReport,
}: ChatHeaderProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { name, average, count } = useProfileFacts(person);

  return (
    <View style={[styles.container, { borderBottomColor: colors.border }]}>
      <View style={styles.personRow}>
        <Pressable
          onPress={onOpenProfile}
          accessibilityRole="link"
          accessibilityLabel={name}
          accessibilityHint={t('user.viewProfile')}
          testID="chat-header-profile"
          style={({ pressed }) => [styles.person, pressed && styles.pressed]}
        >
          <UserAvatar name={person?.display_name} url={person?.avatar_url} size={40} />
          <View style={styles.text}>
            <ThemedText variant="body" numberOfLines={1} style={styles.name}>
              {name}
            </ThemedText>
            <RatingSummary average={average} count={count} />
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Pressable>
        {onReport ? (
          <Pressable
            onPress={onReport}
            accessibilityRole="button"
            accessibilityLabel={t('report.reportUserNamed', { name })}
            testID="chat-header-report"
            style={({ pressed }) => [styles.report, pressed && styles.pressed]}
          >
            <Ionicons name="flag-outline" size={20} color={colors.textSecondary} />
          </Pressable>
        ) : null}
      </View>
      {listingTitle ? (
        <Pressable
          onPress={onOpenListing}
          accessibilityRole="link"
          style={({ pressed }) => [styles.listing, pressed && styles.pressed]}
        >
          <Ionicons name="pricetag-outline" size={14} color={colors.primary} />
          <ThemedText variant="bodySmall" numberOfLines={1} style={styles.listingTitle}>
            {listingTitle}
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { borderBottomWidth: 1, paddingVertical: spacing.two, gap: spacing.one },
  pressed: { opacity: 0.8 },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.two },
  person: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.three,
    minHeight: 44,
  },
  report: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0, gap: spacing.half },
  name: { fontFamily: fontFamily.semibold },
  listing: { flexDirection: 'row', alignItems: 'center', gap: spacing.one, minHeight: 44 },
  listingTitle: { flexShrink: 1 },
});
