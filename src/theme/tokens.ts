import { Platform, type TextStyle } from 'react-native';

import { useTheme as useThemeContext } from '@/contexts/theme-context';

import { darkColors, lightColors } from './colors';

export { darkColors, lightColors } from './colors';

/** The palette of the active scheme (light or dark), as `useTheme().colors` returns it. */
export type ThemeColors = typeof lightColors | typeof darkColors;

export const spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const breakpoints = {
  tablet: 640,
  desktop: 1024,
} as const;

export const maxContentWidth = 1200;

export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
  pill: 999,
} as const;

/**
 * Plus Jakarta Sans font files loaded at startup (see app/_layout.tsx).
 * Keys are the family names registered with expo-font.
 */
export const fontFiles = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

type FontWeightName = keyof typeof fontFiles;

const webFallback = ', system-ui, sans-serif';

/**
 * One family per weight: custom fonts must not rely on `fontWeight`, which
 * would make Android and web synthesize a fake bold.
 */
export const fontFamily = Object.fromEntries(
  Object.entries(fontFiles).map(([weight, name]) => [
    weight,
    Platform.OS === 'web' ? `${name}${webFallback}` : name,
  ]),
) as { readonly [K in FontWeightName]: string };

const weightToFamily: Record<string, FontWeightName> = {
  '100': 'regular',
  '200': 'regular',
  '300': 'regular',
  '400': 'regular',
  normal: 'regular',
  '500': 'medium',
  '600': 'semibold',
  '700': 'bold',
  bold: 'bold',
  '800': 'extrabold',
  '900': 'extrabold',
};

/** Maps a `fontWeight` value to the matching Plus Jakarta Sans family. */
export function fontFamilyForWeight(weight: TextStyle['fontWeight'] | undefined): string {
  return fontFamily[weightToFamily[String(weight ?? '400')] ?? 'regular'];
}

export type TypeScaleName =
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'body'
  | 'bodySmall'
  | 'caption'
  | 'micro'
  | 'button'
  | 'price'
  | 'priceLarge';

export const typeScale = {
  display: { fontFamily: fontFamily.extrabold, fontSize: 36, lineHeight: 44, letterSpacing: -1 },
  h1: { fontFamily: fontFamily.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5 },
  h2: { fontFamily: fontFamily.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.25 },
  h3: { fontFamily: fontFamily.semibold, fontSize: 20, lineHeight: 26, letterSpacing: 0 },
  body: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  bodySmall: { fontFamily: fontFamily.regular, fontSize: 15, lineHeight: 22, letterSpacing: 0 },
  caption: { fontFamily: fontFamily.medium, fontSize: 13, lineHeight: 18, letterSpacing: 0 },
  /** Badges, chips and timestamps; the smallest text in the app. */
  micro: { fontFamily: fontFamily.medium, fontSize: 12, lineHeight: 16, letterSpacing: 0 },
  button: { fontFamily: fontFamily.semibold, fontSize: 16, lineHeight: 20, letterSpacing: 0 },
  /** Price on listing cards. */
  price: { fontFamily: fontFamily.bold, fontSize: 18, lineHeight: 24, letterSpacing: -0.25 },
  /** Price on the listing detail. */
  priceLarge: {
    fontFamily: fontFamily.extrabold,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.5,
  },
} as const satisfies Record<TypeScaleName, TextStyle>;

export function useTheme() {
  const { effectiveScheme, mode, setMode } = useThemeContext();
  const colors = effectiveScheme === 'dark' ? darkColors : lightColors;

  return {
    colors,
    spacing,
    radius,
    typeScale,
    mode,
    setMode,
    scheme: effectiveScheme,
  } as const;
}
