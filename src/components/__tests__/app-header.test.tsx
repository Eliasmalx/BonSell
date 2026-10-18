import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import '@/i18n';
import { AppHeader, headerLogoVariant } from '@/components/app-header';
import { ThemeProvider } from '@/contexts/theme-context';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';

jest.mock('@/global.css', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/lib/auth-provider', () => ({ useAuth: () => ({ user: null }) }));
jest.mock('@/hooks/use-responsive-layout', () => ({ useResponsiveLayout: jest.fn() }));

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), push: jest.fn(), canGoBack: jest.fn(() => true) },
  usePathname: () => '/',
  // Link with asChild renders its child; href is covered by expo-router itself.
  Link: ({ children }: { children: React.ReactNode }) => children,
}));

function setWidth(width: number) {
  const isDesktop = width > 1024;
  const horizontalPadding = isDesktop ? 32 : width >= 640 ? 24 : 16;
  jest.mocked(useResponsiveLayout).mockReturnValue({
    width,
    mode: isDesktop ? 'desktop' : width >= 640 ? 'tablet' : 'mobile',
    isDesktop,
    isMobile: width < 640,
    horizontalPadding,
    maxContentWidth: 1200,
  });
}

async function renderHeader(width: number, props: React.ComponentProps<typeof AppHeader> = {}) {
  setWidth(width);
  await render(
    <ThemeProvider>
      <AppHeader {...props} />
    </ThemeProvider>,
  );
}

const hidden = { includeHiddenElements: true };
const mockRouter = jest.mocked(router);

describe('headerLogoVariant', () => {
  it('uses the full logo when there is room for it', () => {
    expect(headerLogoVariant(328, { hasBack: false, hasTitle: false })).toBe('full');
    expect(headerLogoVariant(328, { hasBack: true, hasTitle: true })).toBe('full');
  });

  it('falls back to the mark when the back button and title leave no room', () => {
    expect(headerLogoVariant(288, { hasBack: true, hasTitle: true })).toBe('mark');
    expect(headerLogoVariant(120, { hasBack: false, hasTitle: false })).toBe('mark');
  });
});

describe('AppHeader', () => {
  beforeEach(() => jest.clearAllMocks());

  it.each([360, 768, 1440])('shows the logo linking home at %ipx', async (width) => {
    await renderHeader(width);
    const link = screen.getByTestId('header-home-link');
    expect(link.props.accessibilityRole).toBe('link');
    expect(link.props.accessibilityLabel).toBe('bon trato');
    expect(screen.getByTestId('logo-light-cropped', hidden)).toBeTruthy();
  });

  it('shows the mark next to the back button and title on narrow phones', async () => {
    await renderHeader(320, { title: 'Advertentie bewerken', showBack: true });
    expect(screen.getByTestId('icon-mark', hidden)).toBeTruthy();
    expect(screen.queryByTestId('logo-light-cropped', hidden)).toBeNull();
    expect(screen.getByText('Advertentie bewerken')).toBeTruthy();
  });

  it('keeps the back button behavior', async () => {
    await renderHeader(360, { title: 'Edit', showBack: true });
    await fireEvent.press(screen.getByLabelText('Back'));
    expect(mockRouter.back).toHaveBeenCalled();

    jest.mocked(mockRouter.canGoBack).mockReturnValueOnce(false);
    await fireEvent.press(screen.getByLabelText('Back'));
    expect(mockRouter.replace).toHaveBeenCalledWith('/(tabs)');
  });
});
