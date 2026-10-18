import AsyncStorage from '@react-native-async-storage/async-storage';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import '@/i18n';
import { Logo, logoSize, LOGO_MIN_WIDTH } from '@/components/logo';
import { ThemeProvider } from '@/contexts/theme-context';

jest.mock('@/global.css', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

async function renderLogo(element: React.ReactElement, scheme: 'light' | 'dark' = 'light') {
  await AsyncStorage.setItem('bonsell_theme', scheme);
  await render(<ThemeProvider>{element}</ThemeProvider>);
}

describe('Logo', () => {
  afterEach(() => AsyncStorage.clear());

  it('exposes the brand name as an image to assistive tech', async () => {
    await renderLogo(<Logo testID="logo" />);
    const logo = screen.getByTestId('logo');
    expect(logo.props.accessibilityRole).toBe('image');
    expect(logo.props.accessibilityLabel).toBe('bon trato');
  });

  it.each([
    ['full', 'light', 'logo-light-cropped'],
    ['full', 'dark', 'logo-dark-cropped'],
    ['mark', 'light', 'icon-mark'],
    ['mark', 'dark', 'icon-mark-dark'],
  ] as const)('renders the %s %s asset', async (variant, scheme, asset) => {
    await renderLogo(<Logo variant={variant} />, scheme);
    expect(await screen.findByTestId(asset, { includeHiddenElements: true })).toBeTruthy();
  });

  it('keeps the aspect ratio and adds a quarter of the mark height as clear space', async () => {
    await renderLogo(<Logo variant="mark" height={32} testID="logo" />);
    const asset = screen.getByTestId('icon-mark', { includeHiddenElements: true });
    expect(asset.props.width).toBe(32);
    expect(asset.props.height).toBe(32);
    expect(StyleSheet.flatten(screen.getByTestId('logo').props.style).padding).toBe(8);
  });

  it('is hidden from assistive tech when decorative', async () => {
    await renderLogo(<Logo variant="mark" decorative testID="logo" />);
    expect(screen.queryByTestId('logo')).toBeNull();
    const logo = screen.getByTestId('logo', { includeHiddenElements: true });
    expect(logo.props.accessibilityLabel).toBeUndefined();
    expect(logo.props['aria-hidden']).toBe(true);
  });

  it('never renders below the minimum width', () => {
    expect(logoSize('full', 20).width).toBe(LOGO_MIN_WIDTH.full);
    expect(logoSize('mark', 10)).toEqual({ width: 24, height: 24 });
    const full = logoSize('full', 40);
    expect(full.width / full.height).toBeCloseTo(404 / 110);
  });
});
