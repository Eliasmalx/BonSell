import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { FormScrollView } from '@/components/form-scroll-view';
import { ThemedButton } from '@/components/themed-button';
import { ThemedSelect } from '@/components/themed-select';
import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import type { useReport } from '@/features/report/hooks/use-report';
import {
  REPORT_DETAILS_MAX,
  REPORT_REASONS,
  type ReportReason,
  type ReportTargetType,
} from '@/lib/reports';
import { radius, spacing, useTheme } from '@/theme/tokens';

type ReportFormProps = {
  targetType: ReportTargetType;
  report: ReturnType<typeof useReport>;
};

/** What is being reported, the reason, optional details and a privacy note. */
export function ReportForm({ targetType, report }: ReportFormProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <FormScrollView contentContainerStyle={styles.container}>
      <View
        style={[styles.target, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <ThemedText variant="caption">{t(`report.targetLabel.${targetType}`)}</ThemedText>
        <ThemedText numberOfLines={3}>{report.summary}</ThemedText>
      </View>

      <View style={styles.group}>
        <ThemedText variant="label">{t('report.reason')}</ThemedText>
        <ThemedSelect
          value={report.reason}
          onChange={(value) => report.setReason(value as ReportReason)}
          accessibilityLabel={t('report.reason')}
          options={REPORT_REASONS.map((value) => ({
            value,
            label: t(`report.reasons.${value}`),
          }))}
        />
        {report.reasonMissing ? (
          <ThemedText variant="bodySmall" style={{ color: colors.error }}>
            {t('report.reasonRequired')}
          </ThemedText>
        ) : null}
      </View>

      <ThemedTextInput
        label={t('report.details')}
        placeholder={t('report.detailsPlaceholder')}
        value={report.details}
        onChangeText={report.setDetails}
        maxLength={REPORT_DETAILS_MAX}
        multiline
        numberOfLines={4}
        style={styles.details}
        showCharacterCount
      />

      <ThemedText variant="bodySmall">{t('report.privacy')}</ThemedText>

      {report.sendFailed ? (
        <View
          style={[styles.message, { borderColor: colors.error }]}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <ThemedText style={{ color: colors.error }}>{t('report.submitError')}</ThemedText>
        </View>
      ) : null}

      <ThemedButton
        title={report.sending ? t('common.loading') : t('report.submit')}
        onPress={report.submit}
        disabled={report.sending}
        fullWidth
      />
    </FormScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.three, paddingTop: spacing.two },
  target: { borderWidth: 1, borderRadius: radius.md, padding: spacing.three, gap: spacing.one },
  group: { gap: spacing.two },
  details: { minHeight: 112, textAlignVertical: 'top' },
  message: { borderWidth: 1, borderRadius: radius.md, padding: spacing.three },
});
