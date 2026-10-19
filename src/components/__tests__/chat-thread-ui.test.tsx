import { fireEvent, render, screen } from '@testing-library/react-native';

import '@/i18n';
import { ChatComposer } from '@/components/chat-composer';
import { MessageBubble } from '@/components/message-bubble';
import { ThemeProvider } from '@/contexts/theme-context';
import { MESSAGE_MAX_LENGTH, type ChatMessage } from '@/lib/chat-thread';

jest.mock('@/global.css', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

async function renderThemed(element: React.ReactElement) {
  await render(<ThemeProvider>{element}</ThemeProvider>);
}

const message: ChatMessage = {
  id: 'm1',
  sender_id: 'me',
  body: 'Is it still available?',
  created_at: '2026-10-19T10:00:00Z',
  read_at: null,
  status: 'sent',
};

describe('MessageBubble', () => {
  it('shows the text and the time', async () => {
    await renderThemed(<MessageBubble message={message} mine timeLabel="10:00" />);
    expect(screen.getByText('Is it still available?')).toBeTruthy();
    expect(screen.getByText('10:00')).toBeTruthy();
    expect(screen.queryByText('Seen')).toBeNull();
  });

  it('shows the seen mark', async () => {
    await renderThemed(<MessageBubble message={message} mine timeLabel="10:00" seen />);
    expect(screen.getByText('Seen')).toBeTruthy();
  });

  it('marks a sending message', async () => {
    await renderThemed(
      <MessageBubble message={{ ...message, status: 'sending' }} mine timeLabel="10:00" />,
    );
    expect(screen.getByLabelText('Sending')).toBeTruthy();
  });

  it('offers a retry for a failed message', async () => {
    const onRetry = jest.fn();
    await renderThemed(
      <MessageBubble
        message={{ ...message, status: 'failed' }}
        mine
        timeLabel="10:00"
        onRetry={onRetry}
      />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Not sent. Tap to retry' }));
    expect(onRetry).toHaveBeenCalled();
  });
});

describe('ChatComposer', () => {
  it('disables sending an empty or blank message', async () => {
    const onSend = jest.fn();
    await renderThemed(<ChatComposer value="   " onChangeText={jest.fn()} onSend={onSend} />);
    const button = screen.getByTestId('chat-composer-send');
    expect(button.props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(button);
    expect(onSend).not.toHaveBeenCalled();
  });

  it('sends a message', async () => {
    const onSend = jest.fn();
    await renderThemed(<ChatComposer value="Hi!" onChangeText={jest.fn()} onSend={onSend} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
    expect(onSend).toHaveBeenCalled();
  });

  it('caps the length and shows the counter near the limit', async () => {
    await renderThemed(<ChatComposer value="short" onChangeText={jest.fn()} onSend={jest.fn()} />);
    expect(screen.getByTestId('chat-composer-input').props.maxLength).toBe(MESSAGE_MAX_LENGTH);
    expect(screen.queryByText(/characters/)).toBeNull();

    await renderThemed(
      <ChatComposer value={'a'.repeat(1900)} onChangeText={jest.fn()} onSend={jest.fn()} />,
    );
    expect(screen.getByText(`1900/${MESSAGE_MAX_LENGTH} characters`)).toBeTruthy();
  });
});
