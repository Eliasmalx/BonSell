/**
 * Per-user limits enforced by the database triggers in
 * 20261020100000_upload_and_rate_limits.sql; keep both in sync. The values
 * here are only used in the messages shown to the user.
 */
export const RATE_LIMITS = {
  listingsDaily: 10,
  conversationsDaily: 20,
  messagesBurst: 15,
  messagesDaily: 300,
} as const;

export type RateLimitKind = keyof typeof RATE_LIMITS;

/** Exception message raised by each trigger. */
const DB_MESSAGES: Record<string, RateLimitKind> = {
  RATE_LIMIT_LISTINGS_DAILY: 'listingsDaily',
  RATE_LIMIT_CONVERSATIONS_DAILY: 'conversationsDaily',
  RATE_LIMIT_MESSAGES_BURST: 'messagesBurst',
  RATE_LIMIT_MESSAGES_DAILY: 'messagesDaily',
};

/** Which limit a Supabase/PostgREST error hit, or null for any other error. */
export function getRateLimit(error: unknown): RateLimitKind | null {
  if (!error || typeof error !== 'object') return null;
  const message = (error as { message?: unknown }).message;
  if (typeof message !== 'string') return null;
  const key = Object.keys(DB_MESSAGES).find((dbMessage) => message.includes(dbMessage));
  return key ? DB_MESSAGES[key] : null;
}

/** i18n key and values for the message of a limit. */
export function rateLimitMessage(kind: RateLimitKind) {
  return { key: `rateLimit.${kind}`, values: { limit: RATE_LIMITS[kind] } } as const;
}
