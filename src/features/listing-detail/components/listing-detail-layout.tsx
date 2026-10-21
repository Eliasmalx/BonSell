import type { ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';

import { detailStyles } from '@/features/listing-detail/components/styles';
import { spacing, useTheme } from '@/theme/tokens';

// Web only: keeps the desktop sidebar in view while the page scrolls.
const stickySidebar = (Platform.OS === 'web'
  ? { position: 'sticky', top: spacing.three }
  : null) as unknown as ViewStyle | null;

type ListingDetailLayoutProps = {
  isDesktop: boolean;
  sidePadding: number;
  notice: ReactNode;
  gallery: ReactNode;
  summary: ReactNode;
  /** Chat/WhatsApp or Edit; null hides the phone action bar. */
  contactActions: ReactNode;
  actionError: ReactNode;
  safetyTips: ReactNode;
  ownerPanel: ReactNode;
  seller: ReactNode;
  about: ReactNode;
  reportLink: ReactNode;
};

/**
 * Desktop: photos and description on the left, a sticky sidebar with price,
 * actions, owner panel and seller on the right. Phones: one column, with the
 * contact actions in a bar that stays reachable while scrolling.
 */
export function ListingDetailLayout(props: ListingDetailLayoutProps) {
  const { isDesktop, sidePadding, contactActions } = props;
  const { colors } = useTheme();

  return (
    <>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: sidePadding }]}
      >
        {props.notice}
        {isDesktop ? (
          <View style={styles.columns}>
            <View style={styles.mainColumn}>
              {props.gallery}
              {props.about}
            </View>
            <View style={[styles.sideColumn, stickySidebar]}>
              <View
                style={[
                  detailStyles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                {props.summary}
                {contactActions}
                {props.actionError}
                {props.reportLink}
              </View>
              {props.safetyTips}
              {props.ownerPanel}
              {props.seller}
            </View>
          </View>
        ) : (
          <View style={styles.stack}>
            {props.gallery}
            {props.summary}
            {props.actionError}
            {props.safetyTips}
            {props.ownerPanel}
            {props.seller}
            {props.about}
            {props.reportLink}
          </View>
        )}
      </ScrollView>
      {!isDesktop && contactActions ? (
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
          {contactActions}
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: { paddingTop: spacing.three, paddingBottom: spacing.five },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.five },
  mainColumn: { flex: 3, minWidth: 0, gap: spacing.four },
  sideColumn: { flex: 2, minWidth: 0, gap: spacing.three },
  stack: { gap: spacing.four },
  actionBar: { borderTopWidth: 1, paddingVertical: spacing.three },
});
