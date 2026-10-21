import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

import {
  REPORT_TARGET_COLUMN,
  buildReportRow,
  isDuplicateReport,
  type ReportReason,
  type ReportTarget,
} from '@/lib/reports';

/** What the reporter sees of the target: a listing title, a name or a message. */
const SUMMARY_QUERY = {
  listing: { table: 'listings', column: 'title' },
  user: { table: 'profiles', column: 'display_name' },
  // RLS only returns messages from the reporter's own conversations.
  message: { table: 'messages', column: 'body' },
} as const;

export type ReportTargetInfo = {
  /** Null when the target no longer exists or is not visible to the reporter. */
  summary: string | null;
  /** The reporter already has an open report on it (one per target). */
  alreadyReported: boolean;
};

export async function fetchReportTarget(
  supabase: SupabaseClient,
  target: ReportTarget,
  reporterId: string,
): Promise<ReportTargetInfo> {
  const { table, column } = SUMMARY_QUERY[target.type];
  const [summaryResult, existing] = await Promise.all([
    supabase.from(table).select(column).eq('id', target.id).maybeSingle(),
    supabase
      .from('reports')
      .select('id')
      .eq('reporter_id', reporterId)
      .eq(REPORT_TARGET_COLUMN[target.type], target.id)
      .in('status', ['open', 'reviewing'])
      .limit(1),
  ]);
  if (summaryResult.error) throw summaryResult.error;
  if (existing.error) throw existing.error;

  const row = z.record(z.string(), z.string().nullable()).nullable().parse(summaryResult.data);
  return {
    summary: row?.[column] ?? null,
    alreadyReported: z.array(z.object({ id: z.string() })).parse(existing.data ?? []).length > 0,
  };
}

/** Sends the report; 'duplicate' when an open one already exists. Throws on other errors. */
export async function submitReport(
  supabase: SupabaseClient,
  input: { target: ReportTarget; reporterId: string; reason: ReportReason; details: string },
): Promise<'sent' | 'duplicate'> {
  const { error } = await supabase
    .from('reports')
    .insert(buildReportRow(input.target, input.reporterId, input.reason, input.details));
  if (isDuplicateReport(error)) return 'duplicate';
  if (error) throw error;
  return 'sent';
}
