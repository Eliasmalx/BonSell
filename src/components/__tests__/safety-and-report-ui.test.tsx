import { fireEvent, render, screen } from '@testing-library/react-native';

import '@/i18n';
import { MessageBubble } from '@/components/message-bubble';
import { SafetyTips } from '@/components/safety-tips';
import { ThemeProvider } from '@/contexts/theme-context';
import type { ChatMessage } from '@/lib/chat-thread';

jest.mock('@/global.css', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

async function renderThemed(element: React.ReactElement) {
  await render(<ThemeProvider>{element}</ThemeProvider>);
}

const message: ChatMessage = {
  id: 'm1',
  sender_id: 'them',
  body: 'Pay me by gift card',
  created_at: '2026-10-20T10:00:00Z',
  read_at: null,
  status: 'sent',
};

describe('SafetyTips', () => {
  it('shows the three safety rules', async () => {
    await renderThemed(<SafetyTips />);
    expect(screen.getByText('Stay safe')).toBeTruthy();
    expect(screen.getByText(/public place/)).toBeTruthy();
    expect(screen.getByText(/pay in advance/)).toBeTruthy();
    expect(screen.getByText(/Never share codes/)).toBeTruthy();
  });
});

describe('MessageBubble reporting', () => {
  it('shows "Report message" after tapping a received message', async () => {
    const onReport = jest.fn();
    await renderThemed(
      <MessageBubble message={message} mine={false} timeLabel="10:00" onReport={onReport} />,
    );
    expect(screen.queryByText('Report message')).toBeNull();
    await fireEvent.press(screen.getByTestId('message-bubble'));
    await fireEvent.press(screen.getByTestId('message-report'));
    expect(onReport).toHaveBeenCalled();
  });

  it('offers reporting as an accessibility action', async () => {
    const onReport = jest.fn();
    await renderThemed(
      <MessageBubble message={message} mine={false} timeLabel="10:00" onReport={onReport} />,
    );
    await fireEvent(screen.getByTestId('message-bubble'), 'accessibilityAction', {
      nativeEvent: { actionName: 'report' },
    });
    expect(onReport).toHaveBeenCalled();
  });

  it('cannot report without a handler (own messages)', async () => {
    await renderThemed(<MessageBubble message={message} mine timeLabel="10:00" />);
    await fireEvent.press(screen.getByTestId('message-bubble'));
    expect(screen.queryByTestId('message-report')).toBeNull();
  });
});
