import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Keyboard } from 'react-native';

import { fetchReportTarget, submitReport } from '@/features/report/api';
import { reportError } from '@/lib/monitoring';
import type { ReportReason, ReportTarget } from '@/lib/reports';
import { useSupabase } from '@/lib/supabase';

/** Loads what is being reported and sends the report (reason required, details optional). */
export function useReport(target: ReportTarget | null, reporterId: string | undefined) {
  const supabase = useSupabase();
  const [reason, setReasonState] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [reasonMissing, setReasonMissing] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);
  const [outcome, setOutcome] = useState<'sent' | 'duplicate' | null>(null);

  const query = useQuery({
    queryKey: ['report-target', target?.type, target?.id, reporterId],
    enabled: Boolean(supabase && target && reporterId),
    // Always fresh: the user may have reported it a moment ago.
    staleTime: 0,
    queryFn: async () => {
      try {
        return await fetchReportTarget(supabase!, target!, reporterId!);
      } catch (error) {
        reportError('Load report target', error);
        throw error;
      }
    },
  });

  const submit = async () => {
    if (!supabase || !target || !reporterId) return;
    if (!reason) return setReasonMissing(true);
    Keyboard.dismiss();
    setSending(true);
    setSendFailed(false);
    try {
      setOutcome(await submitReport(supabase, { target, reporterId, reason, details }));
    } catch (error) {
      reportError('Submit report', error);
      setSendFailed(true);
    } finally {
      setSending(false);
    }
  };

  return {
    loading: query.isPending,
    failed: query.isError,
    retry: () => void query.refetch(),
    summary: query.data?.summary ?? null,
    notFound: query.data !== undefined && query.data.summary === null,
    /** Already reported before, or the database refused a duplicate on send. */
    alreadyReported: outcome === 'duplicate' || Boolean(query.data?.alreadyReported),
    sent: outcome === 'sent',
    reason,
    setReason: (value: ReportReason) => {
      setReasonState(value);
      setReasonMissing(false);
    },
    reasonMissing,
    details,
    setDetails,
    sending,
    sendFailed,
    submit: () => void submit(),
  };
}
