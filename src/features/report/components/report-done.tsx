import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedButton } from '@/components/themed-button';
import { ThemedText } from '@/components/themed-text';
import { goBackOr } from '@/lib/navigation';
import { spacing, useTheme } from '@/theme/tokens';

/** "Thanks for your report", or "Already reported" when one is still open. */
export function ReportDone({ sent }: { sent: boolean }) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View style={styles.done} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Ionicons
        name={sent ? 'checkmark-circle-outline' : 'time-outline'}
        size={48}
        color={colors.primary}
      />
      <ThemedText variant="h3" style={styles.center}>
        {t(sent ? 'report.sentTitle' : 'report.alreadyTitle')}
      </ThemedText>
      <ThemedText variant="bodySmall" style={styles.center}>
        {t(sent ? 'report.sentBody' : 'report.alreadyBody')}
      </ThemedText>
      <ThemedButton title={t('report.back')} onPress={() => goBackOr()} fullWidth />
    </View>
  );
}

const styles = StyleSheet.create({
  done: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.three },
  center: { textAlign: 'center' },
});
