import type { RateLimitKind } from '@/lib/rate-limits';

/** Columns selected for messages (and returned by the insert). */
export const MESSAGE_SELECT = 'id, sender_id, body, created_at, read_at';

/** Same limit as the `messages.body` check constraint. */
export const MESSAGE_MAX_LENGTH = 2000;

export type MessageRow = {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
};

/** `sending`/`failed` messages exist only on this device, with a temporary id. */
export type ChatMessage = MessageRow & {
  status: 'sent' | 'sending' | 'failed';
  /** Why a `failed` message was refused, when it hit a rate limit. */
  failedLimit?: RateLimitKind | null;
};

export function toChatMessage(row: MessageRow): ChatMessage {
  return { ...row, read_at: row.read_at ?? null, status: 'sent' };
}

/** A local message shown right away while the insert is in flight. */
export function pendingMessage(tempId: string, senderId: string, body: string): ChatMessage {
  return {
    id: tempId,
    sender_id: senderId,
    body,
    created_at: new Date().toISOString(),
    read_at: null,
    status: 'sending',
  };
}

/**
 * Adds a message that arrived through Realtime. Our own messages can arrive
 * before the insert returns: they then replace the matching pending message
 * instead of showing twice.
 */
export function mergeIncoming(
  messages: readonly ChatMessage[],
  row: MessageRow,
  userId: string,
): ChatMessage[] {
  if (messages.some((message) => message.id === row.id)) return [...messages];
  if (row.sender_id === userId) {
    const pendingIndex = messages.findIndex(
      (message) => message.status !== 'sent' && message.body === row.body,
    );
    if (pendingIndex !== -1) {
      const next = [...messages];
      next[pendingIndex] = toChatMessage(row);
      return next;
    }
  }
  return [...messages, toChatMessage(row)];
}

/** The insert returned: swap the pending message for the saved one (unless Realtime already did). */
export function confirmSent(
  messages: readonly ChatMessage[],
  tempId: string,
  saved: MessageRow,
): ChatMessage[] {
  if (messages.some((message) => message.id === saved.id)) {
    return messages.filter((message) => message.id !== tempId);
  }
  return messages.map((message) => (message.id === tempId ? toChatMessage(saved) : message));
}

/** `failedLimit` only applies to `failed`; any other status clears it. */
export function setStatus(
  messages: readonly ChatMessage[],
  id: string,
  status: ChatMessage['status'],
  failedLimit: RateLimitKind | null = null,
): ChatMessage[] {
  return messages.map((message) =>
    message.id === id
      ? { ...message, status, failedLimit: status === 'failed' ? failedLimit : null }
      : message,
  );
}

/** A Realtime UPDATE: only read_at can change. */
export function applyReadUpdate(messages: readonly ChatMessage[], row: MessageRow): ChatMessage[] {
  return messages.map((message) =>
    message.id === row.id ? { ...message, read_at: row.read_at } : message,
  );
}

/** Id of my latest sent message when the other person has read it (for a "Seen" mark). */
export function seenMessageId(messages: readonly ChatMessage[], userId: string): string | null {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i];
    if (message.sender_id !== userId || message.status !== 'sent') continue;
    return message.read_at ? message.id : null;
  }
  return null;
}

export function isSameDay(a: string, b: string): boolean {
  return new Date(a).toDateString() === new Date(b).toDateString();
}

/** Day separator: "Today", "Yesterday", or a date (with the year when it is not this year). */
export function formatDayLabel(
  iso: string,
  now: Date,
  locale: string,
  labels: { today: string; yesterday: string },
): string {
  const date = new Date(iso);
  if (date.toDateString() === now.toDateString()) return labels.today;
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return labels.yesterday;
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(date.getFullYear() !== now.getFullYear() && { year: 'numeric' }),
  }).format(date);
}

export function formatMessageTime(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(
    new Date(iso),
  );
}
