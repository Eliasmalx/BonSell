import '@/global.css';

import { Platform } from 'react-native';

import { breakpoints, darkColors, fontFamily, lightColors, maxContentWidth, radius, spacing } from '@/theme/tokens';

export const Colors = {
  light: {
    ...lightColors,
    primaryDark: lightColors.primaryPressed,
    backgroundElement: lightColors.surface,
    backgroundSelected: lightColors.primarySoft,
    danger: lightColors.error,
  },
  dark: {
    ...darkColors,
    primaryDark: darkColors.primaryPressed,
    backgroundElement: darkColors.surface,
    backgroundSelected: darkColors.primarySoft,
    danger: darkColors.error,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: fontFamily.regular,
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: fontFamily.regular,
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: fontFamily.regular,
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = spacing;
export const Radius = radius;
export const Breakpoints = breakpoints;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = maxContentWidth;
