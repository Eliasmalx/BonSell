import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { radius, spacing, useTheme } from '@/theme/tokens';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** The three rules every buyer and seller should follow (listing-safety skill). */
const TIPS: { icon: IconName; key: string }[] = [
  { icon: 'people-outline', key: 'safety.meetInPublic' },
  { icon: 'card-outline', key: 'safety.noAdvancePayment' },
  { icon: 'key-outline', key: 'safety.noCodes' },
];

/** Safety tips shown before contacting someone: on the listing and in a new chat. */
export function SafetyTips() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View
      style={[styles.card, { backgroundColor: colors.primarySoft }]}
      accessibilityRole="summary"
      testID="safety-tips"
    >
      <View style={styles.header}>
        <Ionicons name="shield-checkmark-outline" size={20} color={colors.primary} />
        <ThemedText variant="label" style={{ color: colors.text }} accessibilityRole="header">
          {t('safety.title')}
        </ThemedText>
      </View>
      {TIPS.map((tip) => (
        <View key={tip.key} style={styles.tip}>
          <Ionicons name={tip.icon} size={16} color={colors.primary} style={styles.icon} />
          <ThemedText variant="bodySmall" style={[styles.text, { color: colors.text }]}>
            {t(tip.key)}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.md, padding: spacing.three, gap: spacing.two },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.two },
  tip: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.two },
  icon: { marginTop: 3 },
  text: { flex: 1 },
});
