import { StyleSheet } from 'react-native';

import { radius, spacing } from '@/theme/tokens';

/** Layout pieces shared by the listing detail components. */
export const detailStyles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.four, gap: spacing.three },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.two },
  // Buttons share the row and wrap (e.g. long Dutch labels) instead of shrinking.
  actionItem: { flexGrow: 1, flexBasis: 140 },
  pressed: { opacity: 0.8 },
});
