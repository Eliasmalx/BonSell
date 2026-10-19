/** A row of the `get_my_conversations()` RPC. */
export type ConversationRow = {
  id: string;
  listing_id: string;
  listing_title: string | null;
  listing_status: string | null;
  listing_image_path: string | null;
  other_user_id: string | null;
  other_display_name: string | null;
  other_avatar_url: string | null;
  last_message_body: string | null;
  last_message_sender_id: string | null;
  last_message_at: string | null;
  unread_count: number;
  created_at: string;
};

export type ConversationItem = {
  id: string;
  listingId: string;
  /** Null when the listing is no longer visible (sold, paused, removed…). */
  listingTitle: string | null;
  listingImageUrl: string | null;
  otherUserName: string | null;
  otherUserAvatarUrl: string | null;
  lastMessage: string | null;
  lastMessageIsMine: boolean;
  /** Last activity: the last message, or when the conversation was opened. */
  activityAt: string;
  unreadCount: number;
};

/**
 * Maps inbox rows to list items. RLS hides other users' inactive listings, so
 * those arrive with null listing columns and are shown as unavailable.
 */
export function toConversationItems(
  rows: readonly ConversationRow[],
  userId: string,
  getPublicUrl: (storagePath: string) => string,
): ConversationItem[] {
  return rows.map((row) => ({
    id: String(row.id),
    listingId: String(row.listing_id),
    listingTitle: row.listing_title,
    listingImageUrl: row.listing_image_path ? getPublicUrl(row.listing_image_path) : null,
    otherUserName: row.other_display_name,
    otherUserAvatarUrl: row.other_avatar_url,
    lastMessage: row.last_message_body,
    lastMessageIsMine: row.last_message_sender_id === userId,
    activityAt: row.last_message_at ?? row.created_at,
    unreadCount: Number(row.unread_count) || 0,
  }));
}

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/**
 * Inbox timestamp: the time today, "yesterday", the weekday within the last
 * week, then a short date (with the year once it is not the current one).
 */
export function formatChatTime(
  iso: string,
  now: Date,
  locale: string,
  yesterdayLabel: string,
): string {
  const date = new Date(iso);
  const daysAgo = Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS);
  if (daysAgo <= 0) {
    return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(date);
  }
  if (daysAgo === 1) return yesterdayLabel;
  if (daysAgo < 7) return new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(date);
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== now.getFullYear() && { year: 'numeric' }),
  }).format(date);
}
