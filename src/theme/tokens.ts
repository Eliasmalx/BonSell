import { Platform, type TextStyle } from 'react-native';

import { useTheme as useThemeContext } from '@/contexts/theme-context';

export const lightColors = {
  primary: '#0E7C86',
  primaryPressed: '#0A5F67',
  primarySoft: '#E0F4F5',
  primarySoftPressed: '#C9EBED',
  accent: '#E5533D',
  accentAccessible: '#D3443D',
  highlight: '#F5B93A',
  background: '#FAF7F2',
  surface: '#FFFFFF',
  border: '#E8E1D6',
  text: '#1B2A2F',
  textSecondary: '#5A6B70',
  success: '#2E9E6B',
  warning: '#E8A317',
  error: '#D64545',
  primaryContrast: '#FFFFFF',
  onHighlight: '#1B2A2F',
  onAccent: '#FFFFFF',
} as const;

export const darkColors = {
  background: '#0D1B1E',
  surface: '#14282C',
  text: '#E8F1F2',
  primary: '#3FC1CC',
  primaryPressed: '#70D5DC',
  primarySoft: '#1B3F44',
  primarySoftPressed: '#24525A',
  accent: '#FF8A7D',
  accentAccessible: '#FF8A7D',
  highlight: '#F2C14E',
  border: '#2A454A',
  textSecondary: '#A8BEC2',
  success: '#5CC78A',
  warning: '#F2C14E',
  error: '#FF7B7B',
  primaryContrast: '#0D1B1E',
  onHighlight: '#1B2A2F',
  onAccent: '#0D1B1E',
} as const;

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
  | 'button';

export const typeScale = {
  display: { fontFamily: fontFamily.extrabold, fontSize: 36, lineHeight: 44, letterSpacing: -1 },
  h1: { fontFamily: fontFamily.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5 },
  h2: { fontFamily: fontFamily.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.25 },
  h3: { fontFamily: fontFamily.semibold, fontSize: 20, lineHeight: 26, letterSpacing: 0 },
  body: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  bodySmall: { fontFamily: fontFamily.regular, fontSize: 15, lineHeight: 22, letterSpacing: 0 },
  caption: { fontFamily: fontFamily.medium, fontSize: 13, lineHeight: 18, letterSpacing: 0 },
  button: { fontFamily: fontFamily.semibold, fontSize: 16, lineHeight: 20, letterSpacing: 0 },
} as const satisfies Record<TypeScaleName, TextStyle>;

export const typography = {
  fontFamily,
  scale: typeScale,
  fontSize: {
    label: 13,
    muted: 15,
    body: 16,
    subtitle: 20,
    title: 28,
  },
  lineHeight: {
    label: 18,
    muted: 22,
    body: 24,
    subtitle: 26,
    title: 34,
  },
} as const;

export function useTheme() {
  const { effectiveScheme, mode, setMode } = useThemeContext();
  const colors = effectiveScheme === 'dark' ? darkColors : lightColors;

  return {
    colors,
    spacing,
    radius,
    typography,
    mode,
    setMode,
    scheme: effectiveScheme,
  } as const;
}
