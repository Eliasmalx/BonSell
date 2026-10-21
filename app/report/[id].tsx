import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { ReportDone } from '@/features/report/components/report-done';
import { ReportForm } from '@/features/report/components/report-form';
import { useReport } from '@/features/report/hooks/use-report';
import { useAuth } from '@/lib/auth-provider';
import { parseReportTarget } from '@/lib/reports';

/** Report a listing, a user or a chat message (`/report/<id>?type=listing|user|message`). */
export default function ReportScreen() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ id?: string; type?: string }>();
  const target = useMemo(
    () => parseReportTarget(params),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the id and type matter
    [params.id, params.type],
  );
  const report = useReport(target, user?.id);
  const title = t(`report.title.${target?.type ?? 'listing'}`);

  const content = !target ? (
    <EmptyState title={t('report.notFound')} />
  ) : report.sent || report.alreadyReported ? (
    <ReportDone sent={report.sent} />
  ) : report.loading ? (
    <LoadingState />
  ) : report.failed ? (
    <ErrorState title={t('common.error')} actionLabel={t('common.retry')} onAction={report.retry} />
  ) : report.notFound ? (
    <EmptyState title={t('report.notFound')} />
  ) : (
    <ReportForm targetType={target.type} report={report} />
  );

  return <Screen title={title}>{content}</Screen>;
}
