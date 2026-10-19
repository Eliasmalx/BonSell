import { formatChatTime, toConversationItems, type ConversationRow } from '@/lib/conversations';

const ME = 'me';
const getPublicUrl = (path: string) => `https://cdn.test/${path}`;

function row(overrides: Partial<ConversationRow> = {}): ConversationRow {
  return {
    id: 'c1',
    listing_id: 'l1',
    listing_title: 'Dive gear',
    listing_status: 'active',
    listing_image_path: 'l1/cover.jpg',
    other_user_id: 'u2',
    other_display_name: 'Ana B.',
    other_avatar_url: null,
    last_message_body: 'Still available?',
    last_message_sender_id: 'u2',
    last_message_at: '2026-10-19T09:30:00Z',
    unread_count: 2,
    created_at: '2026-10-18T08:00:00Z',
    ...overrides,
  };
}

describe('toConversationItems', () => {
  it('maps a row to a list item', () => {
    expect(toConversationItems([row()], ME, getPublicUrl)).toEqual([
      {
        id: 'c1',
        listingId: 'l1',
        listingTitle: 'Dive gear',
        listingImageUrl: 'https://cdn.test/l1/cover.jpg',
        otherUserName: 'Ana B.',
        otherUserAvatarUrl: null,
        lastMessage: 'Still available?',
        lastMessageIsMine: false,
        activityAt: '2026-10-19T09:30:00Z',
        unreadCount: 2,
      },
    ]);
  });

  it('flags messages sent by the current user', () => {
    const [item] = toConversationItems([row({ last_message_sender_id: ME })], ME, getPublicUrl);
    expect(item.lastMessageIsMine).toBe(true);
  });

  it('falls back to created_at when there are no messages yet', () => {
    const [item] = toConversationItems(
      [row({ last_message_at: null, last_message_body: null, last_message_sender_id: null })],
      ME,
      getPublicUrl,
    );
    expect(item.activityAt).toBe('2026-10-18T08:00:00Z');
    expect(item.lastMessage).toBeNull();
    expect(item.lastMessageIsMine).toBe(false);
  });

  it('keeps a hidden listing as null, without an image', () => {
    const [item] = toConversationItems(
      [row({ listing_title: null, listing_status: null, listing_image_path: null })],
      ME,
      getPublicUrl,
    );
    expect(item.listingTitle).toBeNull();
    expect(item.listingImageUrl).toBeNull();
  });
});

describe('formatChatTime', () => {
  const now = new Date(2026, 9, 19, 15, 0); // Mon 19 Oct 2026, 15:00 local
  const at = (...args: [number, number, number, number?, number?]) =>
    new Date(...(args as [number, number, number, number, number])).toISOString();

  it('shows the time for today', () => {
    expect(formatChatTime(at(2026, 9, 19, 9, 5), now, 'en-GB', 'Yesterday')).toBe('09:05');
  });

  it('shows the yesterday label', () => {
    expect(formatChatTime(at(2026, 9, 18, 23, 59), now, 'en-GB', 'Yesterday')).toBe('Yesterday');
  });

  it('shows the weekday within the last week', () => {
    expect(formatChatTime(at(2026, 9, 14, 12), now, 'en-GB', 'Yesterday')).toBe('Wed');
  });

  it('shows a short date for older messages', () => {
    expect(formatChatTime(at(2026, 9, 1, 12), now, 'en-GB', 'Yesterday')).toBe('1 Oct');
  });

  it('adds the year for previous years', () => {
    expect(formatChatTime(at(2025, 11, 30, 12), now, 'en-GB', 'Yesterday')).toBe('30 Dec 2025');
  });
});
