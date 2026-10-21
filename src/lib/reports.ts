/** What can be reported (listing-safety skill: listings, users and chat messages). */
export type ReportTargetType = 'listing' | 'user' | 'message';
export type ReportTarget = { type: ReportTargetType; id: string };

/** Same values as the `reports.reason` check constraint. */
export const REPORT_REASONS = ['spam', 'scam', 'inappropriate', 'harassment', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

/** Same limit as the `reports.details` check constraint. */
export const REPORT_DETAILS_MAX = 1000;

/** Column of `reports` that points at each kind of target. */
export const REPORT_TARGET_COLUMN = {
  listing: 'listing_id',
  user: 'reported_user_id',
  message: 'message_id',
} as const satisfies Record<ReportTargetType, string>;

/** Route to the report screen; listings keep the short `/report/<id>` form. */
export function reportHref(target: ReportTarget): `/report/${string}` {
  return target.type === 'listing'
    ? `/report/${target.id}`
    : `/report/${target.id}?type=${target.type}`;
}

/** Reads the target from the report screen's route params (`type` defaults to listing). */
export function parseReportTarget(params: {
  id?: string | string[];
  type?: string | string[];
}): ReportTarget | null {
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const rawType = Array.isArray(params.type) ? params.type[0] : params.type;
  if (!id) return null;
  const type = (rawType ?? 'listing') as ReportTargetType;
  return type in REPORT_TARGET_COLUMN ? { type, id } : null;
}

/** The row to insert for a report. */
export function buildReportRow(
  target: ReportTarget,
  reporterId: string,
  reason: ReportReason,
  details: string,
) {
  return {
    reporter_id: reporterId,
    [REPORT_TARGET_COLUMN[target.type]]: target.id,
    reason,
    details: details.trim() || null,
  };
}

/** Postgres unique_violation: there is already an open report from this user for this target. */
export function isDuplicateReport(error: { code?: string } | null | undefined): boolean {
  return error?.code === '23505';
}
