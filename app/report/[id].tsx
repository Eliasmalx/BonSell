import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, View } from 'react-native';

import { FormScrollView } from '@/components/form-scroll-view';
import { Screen } from '@/components/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { ThemedButton } from '@/components/themed-button';
import { ThemedSelect } from '@/components/themed-select';
import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { useAuth } from '@/lib/auth-provider';
import { goBackOr } from '@/lib/navigation';
import {
  REPORT_DETAILS_MAX,
  REPORT_REASONS,
  REPORT_TARGET_COLUMN,
  buildReportRow,
  isDuplicateReport,
  parseReportTarget,
  type ReportReason,
  type ReportTarget,
} from '@/lib/reports';
import { useSupabase } from '@/lib/supabase';
import { radius, spacing, useTheme } from '@/theme/tokens';
import { reportError } from '@/lib/monitoring';

type LoadState = 'loading' | 'ready' | 'alreadyReported' | 'notFound' | 'error' | 'sent';

/** Reads what is being reported, so the reporter sees what they are flagging. */
async function fetchTargetSummary(
  supabase: NonNullable<ReturnType<typeof useSupabase>>,
  target: ReportTarget,
): Promise<string | null> {
  if (target.type === 'listing') {
    const { data, error } = await supabase
      .from('listings')
      .select('title')
      .eq('id', target.id)
      .maybeSingle();
    if (error) throw error;
    return data?.title ?? null;
  }
  if (target.type === 'user') {
    const { data, error } = await supabase
      .from('profiles')
      .select('display_name')
      .eq('id', target.id)
      .maybeSingle();
    if (error) throw error;
    return data?.display_name ?? null;
  }
  // RLS only returns messages from the reporter's own conversations.
  const { data, error } = await supabase
    .from('messages')
    .select('body')
    .eq('id', target.id)
    .maybeSingle();
  if (error) throw error;
  return data?.body ?? null;
}

/** Report a listing, a user or a chat message (`/report/<id>?type=listing|user|message`). */
export default function ReportScreen() {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ id?: string; type?: string }>();
  const target = useMemo(
    () => parseReportTarget(params),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the id and type matter
    [params.id, params.type],
  );
  const userId = user?.id;

  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [reloadKey, setReloadKey] = useState(0);
  const [summary, setSummary] = useState<string | null>(null);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [reasonError, setReasonError] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(false);

  useEffect(() => {
    if (!supabase || !userId || !target) return;
    let active = true;
    const load = async () => {
      try {
        const [targetSummary, existing] = await Promise.all([
          fetchTargetSummary(supabase, target),
          // Only one open report per target (enforced by the database too).
          supabase
            .from('reports')
            .select('id')
            .eq('reporter_id', userId)
            .eq(REPORT_TARGET_COLUMN[target.type], target.id)
            .in('status', ['open', 'reviewing'])
            .limit(1),
        ]);
        if (existing.error) throw existing.error;
        if (!active) return;
        setSummary(targetSummary);
        setLoadState(
          targetSummary === null
            ? 'notFound'
            : (existing.data ?? []).length > 0
              ? 'alreadyReported'
              : 'ready',
        );
      } catch (err) {
        reportError('Load report target', err);
        if (active) setLoadState('error');
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [supabase, userId, target, reloadKey]);

  const title = t(`report.title.${target?.type ?? 'listing'}`);

  if (!target) {
    return (
      <Screen title={title}>
        <EmptyState title={t('report.notFound')} />
      </Screen>
    );
  }

  const submit = async () => {
    if (!supabase || !userId) return;
    if (!reason) {
      setReasonError(true);
      return;
    }
    Keyboard.dismiss();
    setSending(true);
    setSendError(false);
    const { error } = await supabase
      .from('reports')
      .insert(buildReportRow(target, userId, reason, details));
    setSending(false);
    if (isDuplicateReport(error)) {
      setLoadState('alreadyReported');
      return;
    }
    if (error) {
      reportError('Submit report', error);
      setSendError(true);
      return;
    }
    setLoadState('sent');
  };

  if (loadState === 'loading') {
    return (
      <Screen title={title}>
        <LoadingState />
      </Screen>
    );
  }

  if (loadState === 'error') {
    return (
      <Screen title={title}>
        <ErrorState
          title={t('common.error')}
          actionLabel={t('common.retry')}
          onAction={() => {
            setLoadState('loading');
            setReloadKey((key) => key + 1);
          }}
        />
      </Screen>
    );
  }

  if (loadState === 'notFound') {
    return (
      <Screen title={title}>
        <EmptyState title={t('report.notFound')} />
      </Screen>
    );
  }

  if (loadState === 'sent' || loadState === 'alreadyReported') {
    const sent = loadState === 'sent';
    return (
      <Screen title={title}>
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
      </Screen>
    );
  }

  return (
    <Screen title={title}>
      <FormScrollView contentContainerStyle={styles.container}>
        <View
          style={[styles.target, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <ThemedText variant="caption">{t(`report.targetLabel.${target.type}`)}</ThemedText>
          <ThemedText numberOfLines={3}>{summary}</ThemedText>
        </View>

        <View style={styles.group}>
          <ThemedText variant="label">{t('report.reason')}</ThemedText>
          <ThemedSelect
            value={reason}
            onChange={(value) => {
              setReason(value as ReportReason);
              setReasonError(false);
            }}
            accessibilityLabel={t('report.reason')}
            options={REPORT_REASONS.map((value) => ({
              value,
              label: t(`report.reasons.${value}`),
            }))}
          />
          {reasonError ? (
            <ThemedText variant="bodySmall" style={{ color: colors.error }}>
              {t('report.reasonRequired')}
            </ThemedText>
          ) : null}
        </View>

        <View>
          <ThemedTextInput
            label={t('report.details')}
            placeholder={t('report.detailsPlaceholder')}
            value={details}
            onChangeText={setDetails}
            maxLength={REPORT_DETAILS_MAX}
            multiline
            numberOfLines={4}
            style={styles.details}
            showCharacterCount
          />
        </View>

        <ThemedText variant="bodySmall">{t('report.privacy')}</ThemedText>

        {sendError ? (
          <View
            style={[styles.message, { borderColor: colors.error }]}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            <ThemedText style={{ color: colors.error }}>{t('report.submitError')}</ThemedText>
          </View>
        ) : null}

        <ThemedButton
          title={sending ? t('common.loading') : t('report.submit')}
          onPress={() => void submit()}
          disabled={sending}
          fullWidth
        />
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.three, paddingTop: spacing.two },
  target: { borderWidth: 1, borderRadius: radius.md, padding: spacing.three, gap: spacing.one },
  group: { gap: spacing.two },
  details: { minHeight: 112, textAlignVertical: 'top' },
  message: { borderWidth: 1, borderRadius: radius.md, padding: spacing.three },
  done: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.three },
  center: { textAlign: 'center' },
});
