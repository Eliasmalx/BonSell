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

export const typography = {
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
  fontWeight: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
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
