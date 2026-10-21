import { fireEvent, render, screen } from '@testing-library/react-native';

import '@/i18n';
import ReportScreen from '../../../app/report/[id]';
import { ThemeProvider } from '@/contexts/theme-context';
import { createFakeSupabase } from '@/test-utils/fake-supabase';

jest.mock('@/global.css', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'listing-1', type: 'listing' }),
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: () => true },
}));
jest.mock('@/components/screen', () => {
  const { Text, View } = jest.requireActual('react-native');
  return {
    Screen: ({ title, children }: { title?: string; children: React.ReactNode }) => (
      <View>
        <Text>{title}</Text>
        {children}
      </View>
    ),
  };
});
jest.mock('@/lib/auth-provider', () => ({ useAuth: () => ({ user: { id: 'reporter-1' } }) }));

let mockFake = createFakeSupabase();
jest.mock('@/lib/supabase', () => ({ useSupabase: () => mockFake.client }));

async function renderReport() {
  await render(
    <ThemeProvider>
      <ReportScreen />
    </ThemeProvider>,
  );
}

beforeEach(() => {
  mockFake = createFakeSupabase();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('ReportScreen', () => {
  it('asks for a reason, then sends the report and thanks the user', async () => {
    mockFake.respond('listings', { data: { title: 'Kayak for sale' } });
    mockFake.respond('reports', { data: [] }, { error: null });
    await renderReport();

    expect(await screen.findByText('Kayak for sale')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Send report' }));
    expect(screen.getByText('Choose a reason.')).toBeTruthy();
    expect(mockFake.inserts).toHaveLength(0);

    await fireEvent.press(screen.getByRole('button', { name: 'Reason: Scam' }));
    await fireEvent.changeText(screen.getByLabelText('Details'), '  Asks for a deposit  ');
    await fireEvent.press(screen.getByRole('button', { name: 'Send report' }));

    expect(await screen.findByText('Thanks for your report')).toBeTruthy();
    expect(mockFake.inserts).toEqual([
      {
        table: 'reports',
        rows: {
          reporter_id: 'reporter-1',
          listing_id: 'listing-1',
          reason: 'scam',
          details: 'Asks for a deposit',
        },
      },
    ]);
  });

  it('says so when the user already has an open report on it', async () => {
    mockFake.respond('listings', { data: { title: 'Kayak for sale' } });
    mockFake.respond('reports', { data: [{ id: 'report-1' }] });
    await renderReport();
    expect(await screen.findByText('Already reported')).toBeTruthy();
  });

  it('treats a duplicate on send as already reported', async () => {
    mockFake.respond('listings', { data: { title: 'Kayak for sale' } });
    mockFake.respond('reports', { data: [] }, { error: { code: '23505' } });
    await renderReport();
    await screen.findByText('Kayak for sale');
    await fireEvent.press(screen.getByRole('button', { name: 'Reason: Spam' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Send report' }));
    expect(await screen.findByText('Already reported')).toBeTruthy();
  });

  it('keeps the form and explains when sending fails', async () => {
    mockFake.respond('listings', { data: { title: 'Kayak for sale' } });
    mockFake.respond('reports', { data: [] }, { error: { code: '500' } });
    await renderReport();
    await screen.findByText('Kayak for sale');
    await fireEvent.press(screen.getByRole('button', { name: 'Reason: Spam' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Send report' }));
    expect(await screen.findByText('Could not submit the report. Please try again.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Send report' })).toBeTruthy();
  });

  it('shows that the content is gone when the listing no longer exists', async () => {
    mockFake.respond('listings', { data: null });
    mockFake.respond('reports', { data: [] });
    await renderReport();
    expect(await screen.findByText('This content is no longer available.')).toBeTruthy();
  });

  it('offers a retry when loading fails', async () => {
    mockFake.respond('listings', { error: { message: 'offline' } }, { data: { title: 'Kayak' } });
    mockFake.respond('reports', { data: [] }, { data: [] });
    await renderReport();
    await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Kayak')).toBeTruthy();
  });
});
