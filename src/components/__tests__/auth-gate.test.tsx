import { Slot, useGlobalSearchParams, usePathname } from 'expo-router';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import '@/i18n';
import { AuthGate } from '@/components/auth-gate';
import { ThemeProvider } from '@/contexts/theme-context';
import { setPendingReturnTo } from '@/lib/return-to';

jest.mock('@/global.css', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

type AuthState = {
  loading: boolean;
  user: { id: string } | null;
  onboardingCompleted: boolean;
  recoveryMode: boolean;
  authCheckFailed: boolean;
};

const signedOut: AuthState = {
  loading: false,
  user: null,
  onboardingCompleted: false,
  recoveryMode: false,
  authCheckFailed: false,
};
const newUser: AuthState = { ...signedOut, user: { id: 'u1' } };
const member: AuthState = { ...newUser, onboardingCompleted: true };

let mockAuth: AuthState = signedOut;
const mockRetry = jest.fn();
jest.mock('@/lib/auth-provider', () => ({
  useAuth: () => ({ ...mockAuth, retryAuthCheck: mockRetry }),
}));

function page(name: string) {
  function Page() {
    return <Text>{name}</Text>;
  }
  return Page;
}

/** Shows where the router ended up (the router's own matchers need a sync render). */
function Location() {
  const pathname = usePathname();
  const params = useGlobalSearchParams();
  return (
    <>
      <Text testID="pathname">{pathname}</Text>
      <Text testID="params">{JSON.stringify(params)}</Text>
    </>
  );
}

const pathname = () => screen.getByTestId('pathname').props.children as string;
const params = () => JSON.parse(screen.getByTestId('params').props.children as string);

// A small app with the same route groups as app/: public tabs, a protected tab,
// the auth screens and a legal page.
const routes = {
  _layout: () => (
    <ThemeProvider>
      <AuthGate>
        <Slot />
      </AuthGate>
      <Location />
    </ThemeProvider>
  ),
  '(tabs)/index': page('home'),
  '(tabs)/listing/[id]': page('listing'),
  '(tabs)/publish': page('publish'),
  '(auth)/signin': page('signin'),
  '(auth)/onboarding': page('onboarding'),
  '(auth)/reset-password': page('reset-password'),
  privacy: page('privacy'),
};

async function open(url: string, auth: AuthState) {
  mockAuth = auth;
  await renderRouter(routes, { initialUrl: url });
}

beforeEach(() => {
  mockRetry.mockReset();
  setPendingReturnTo(null);
});

describe('AuthGate', () => {
  it('lets signed-out visitors browse public routes', async () => {
    await open('/listing/42', signedOut);
    expect(await screen.findByText('listing')).toBeTruthy();
    expect(pathname()).toBe('/listing/42');
  });

  it('sends signed-out visitors from a protected route to sign-in, remembering it', async () => {
    await open('/publish', signedOut);
    expect(await screen.findByText('signin')).toBeTruthy();
    expect(pathname()).toBe('/signin');
    expect(params()).toEqual({ returnTo: '/publish' });
  });

  it('forces onboarding on the first sign-in', async () => {
    await open('/publish', newUser);
    expect(await screen.findByText('onboarding')).toBeTruthy();
    expect(pathname()).toBe('/onboarding');
  });

  it('keeps the legal pages readable during onboarding', async () => {
    await open('/privacy', newUser);
    expect(await screen.findByText('privacy')).toBeTruthy();
    expect(pathname()).toBe('/privacy');
  });

  it('returns a signed-in member to the page that asked for sign-in', async () => {
    setPendingReturnTo('/listing/42');
    await open('/signin', member);
    expect(await screen.findByText('listing')).toBeTruthy();
    expect(pathname()).toBe('/listing/42');
  });

  it('sends a signed-in member from the auth screens to home', async () => {
    await open('/signin', member);
    expect(await screen.findByText('home')).toBeTruthy();
    expect(pathname()).toBe('/');
  });

  it('holds a recovering user on the reset-password screen', async () => {
    await open('/publish', { ...member, recoveryMode: true });
    expect(await screen.findByText('reset-password')).toBeTruthy();
    expect(pathname()).toBe('/reset-password');
  });

  it('shows a retry instead of onboarding when the account check failed', async () => {
    await open('/publish', { ...newUser, loading: true, authCheckFailed: true });
    expect(await screen.findByText('Could not connect')).toBeTruthy();
    expect(screen.queryByText('onboarding')).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(mockRetry).toHaveBeenCalledTimes(1);
  });
});
