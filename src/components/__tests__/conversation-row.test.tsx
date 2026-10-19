import { fireEvent, render, screen } from '@testing-library/react-native';

import '@/i18n';
import { ConversationRow } from '@/components/conversation-row';
import { ThemeProvider } from '@/contexts/theme-context';
import type { ConversationItem } from '@/lib/conversations';

jest.mock('@/global.css', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const base: ConversationItem = {
  id: 'c1',
  listingId: 'l1',
  listingTitle: 'Dive gear',
  listingImageUrl: null,
  otherUserName: 'Ana B.',
  otherUserAvatarUrl: null,
  lastMessage: 'Still available?',
  lastMessageIsMine: false,
  activityAt: '2026-10-19T09:30:00Z',
  unreadCount: 0,
};

async function renderRow(overrides: Partial<ConversationItem> = {}, onPress = jest.fn()) {
  await render(
    <ThemeProvider>
      <ConversationRow
        conversation={{ ...base, ...overrides }}
        timeLabel="09:30"
        onPress={onPress}
      />
    </ThemeProvider>,
  );
  return onPress;
}

describe('ConversationRow', () => {
  it('shows who, which listing, the last message and the time', async () => {
    await renderRow();
    expect(screen.getByText('Ana B.')).toBeTruthy();
    expect(screen.getByText('Dive gear')).toBeTruthy();
    expect(screen.getByText('Still available?')).toBeTruthy();
    expect(screen.getByText('09:30')).toBeTruthy();
    expect(screen.queryByTestId('conversation-unread-badge')).toBeNull();
  });

  it('shows the unread count and announces it', async () => {
    await renderRow({ unreadCount: 3 });
    expect(screen.getByTestId('conversation-unread-badge')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
    expect(
      screen.getByRole('button', {
        name: 'Chat with Ana B. about Dive gear, 3 unread messages, Still available?, 09:30',
      }),
    ).toBeTruthy();
  });

  it('caps the badge at 99+', async () => {
    await renderRow({ unreadCount: 120 });
    expect(screen.getByText('99+')).toBeTruthy();
  });

  it('prefixes my own last message', async () => {
    await renderRow({ lastMessageIsMine: true, lastMessage: 'Deal!' });
    expect(screen.getByText('You: Deal!')).toBeTruthy();
  });

  it('handles a hidden listing and an empty conversation', async () => {
    await renderRow({ listingTitle: null, lastMessage: null });
    expect(screen.getByText('Listing no longer available')).toBeTruthy();
    expect(screen.getByText('No messages yet')).toBeTruthy();
  });

  it('opens the conversation on press', async () => {
    const onPress = await renderRow();
    await fireEvent.press(screen.getByTestId('conversation-row'));
    expect(onPress).toHaveBeenCalled();
  });
});
