import {
  applyReadUpdate,
  confirmSent,
  formatDayLabel,
  isSameDay,
  mergeIncoming,
  pendingMessage,
  seenMessageId,
  setStatus,
  toChatMessage,
  type ChatMessage,
  type MessageRow,
} from '@/lib/chat-thread';

const ME = 'me';
const THEM = 'them';

function saved(
  id: string,
  senderId: string,
  body: string,
  readAt: string | null = null,
): MessageRow {
  return { id, sender_id: senderId, body, created_at: '2026-10-19T10:00:00Z', read_at: readAt };
}

describe('sending a message', () => {
  const pending = pendingMessage('tmp-1', ME, 'Hello');

  it('starts as a local sending message', () => {
    expect(pending).toMatchObject({ id: 'tmp-1', sender_id: ME, body: 'Hello', status: 'sending' });
  });

  it('is replaced by the saved row when the insert returns first', () => {
    const next = confirmSent([pending], 'tmp-1', saved('m1', ME, 'Hello'));
    expect(next).toEqual([toChatMessage(saved('m1', ME, 'Hello'))]);
  });

  it('is replaced by the Realtime echo when it arrives first, without duplicates', () => {
    const afterEcho = mergeIncoming([pending], saved('m1', ME, 'Hello'), ME);
    expect(afterEcho.map((m) => [m.id, m.status])).toEqual([['m1', 'sent']]);
    const afterInsert = confirmSent(afterEcho, 'tmp-1', saved('m1', ME, 'Hello'));
    expect(afterInsert.map((m) => m.id)).toEqual(['m1']);
  });

  it('can be marked as failed and retried', () => {
    const failed = setStatus([pending], 'tmp-1', 'failed');
    expect(failed[0].status).toBe('failed');
    expect(setStatus(failed, 'tmp-1', 'sending')[0].status).toBe('sending');
  });
});

describe('mergeIncoming', () => {
  it('appends messages from the other person', () => {
    const next = mergeIncoming([], saved('m1', THEM, 'Hi'), ME);
    expect(next.map((m) => m.id)).toEqual(['m1']);
  });

  it('ignores a message it already has', () => {
    const existing = [toChatMessage(saved('m1', THEM, 'Hi'))];
    expect(mergeIncoming(existing, saved('m1', THEM, 'Hi'), ME)).toHaveLength(1);
  });

  it('does not swallow their message with the same text as my pending one', () => {
    const next = mergeIncoming([pendingMessage('tmp', ME, 'ok')], saved('m2', THEM, 'ok'), ME);
    expect(next.map((m) => m.id)).toEqual(['tmp', 'm2']);
  });
});

describe('read state', () => {
  const messages: ChatMessage[] = [
    toChatMessage(saved('m1', ME, 'a')),
    toChatMessage(saved('m2', THEM, 'b')),
    toChatMessage(saved('m3', ME, 'c')),
  ];

  it('applies read_at from a Realtime update', () => {
    const next = applyReadUpdate(messages, saved('m3', ME, 'c', '2026-10-19T10:05:00Z'));
    expect(next[2].read_at).toBe('2026-10-19T10:05:00Z');
    expect(next[0].read_at).toBeNull();
  });

  it('marks my latest message as seen only once it is read', () => {
    expect(seenMessageId(messages, ME)).toBeNull();
    const read = applyReadUpdate(messages, saved('m3', ME, 'c', '2026-10-19T10:05:00Z'));
    expect(seenMessageId(read, ME)).toBe('m3');
  });

  it('ignores pending messages when looking for the seen mark', () => {
    const read = applyReadUpdate(messages, saved('m3', ME, 'c', '2026-10-19T10:05:00Z'));
    expect(seenMessageId([...read, pendingMessage('tmp', ME, 'd')], ME)).toBe('m3');
  });
});

describe('day labels', () => {
  const now = new Date(2026, 9, 19, 15, 0);
  const labels = { today: 'Today', yesterday: 'Yesterday' };
  const at = (y: number, m: number, d: number, h = 12) => new Date(y, m, d, h).toISOString();

  it('compares calendar days', () => {
    expect(isSameDay(at(2026, 9, 19, 0), at(2026, 9, 19, 23))).toBe(true);
    expect(isSameDay(at(2026, 9, 18, 23), at(2026, 9, 19, 0))).toBe(false);
  });

  it('says today and yesterday', () => {
    expect(formatDayLabel(at(2026, 9, 19), now, 'en-GB', labels)).toBe('Today');
    expect(formatDayLabel(at(2026, 9, 18), now, 'en-GB', labels)).toBe('Yesterday');
  });

  it('shows the full date otherwise, with the year only for other years', () => {
    // Punctuation between the parts depends on the ICU version, so only check the parts.
    const thisYear = formatDayLabel(at(2026, 9, 1), now, 'en-GB', labels);
    expect(thisYear).toMatch(/Thursday.*1 October$/);
    const lastYear = formatDayLabel(at(2025, 11, 30), now, 'en-GB', labels);
    expect(lastYear).toMatch(/Tuesday.*30 December 2025$/);
  });
});

describe('failed messages and rate limits', () => {
  const pending = pendingMessage('tmp-1', ME, 'Hello');

  it('remembers which limit refused the message', () => {
    const failed = setStatus([pending], 'tmp-1', 'failed', 'messagesBurst');
    expect(failed[0]).toMatchObject({ status: 'failed', failedLimit: 'messagesBurst' });
  });

  it('clears the reason when the message is retried', () => {
    const failed = setStatus([pending], 'tmp-1', 'failed', 'messagesBurst');
    expect(setStatus(failed, 'tmp-1', 'sending')[0].failedLimit).toBeNull();
  });
});
