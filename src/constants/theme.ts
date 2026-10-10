import '@/global.css';

import { Platform } from 'react-native';

const brand = {
  primary: '#0B7285',
  primaryDark: '#095C6B',
  primaryContrast: '#FFFFFF',
  accent: '#F76707',
} as const;

export const Colors = {
  light: {
    ...brand,
    text: '#11181C',
    textSecondary: '#5A646B',
    background: '#FFFFFF',
    backgroundElement: '#F1F3F5',
    backgroundSelected: '#E3E7EA',
    border: '#DDE2E6',
    success: '#2F9E44',
    danger: '#E03131',
  },
  dark: {
    ...brand,
    primary: '#22A6B3',
    primaryDark: '#1B8794',
    accent: '#FF922B',
    text: '#ECEDEE',
    textSecondary: '#A6ADB4',
    background: '#0B0D0E',
    backgroundElement: '#1A1D1F',
    backgroundSelected: '#25292C',
    border: '#2A2F33',
    success: '#51CF66',
    danger: '#FF6B6B',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  sm: 6,
  md: 10,
  lg: 16,
  pill: 999,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
