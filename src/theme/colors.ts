/**
 * Color palettes. Kept free of imports so Node tooling (app.config.ts and the
 * scripts in scripts/brand/) can read the same tokens the app uses.
 */
export const lightColors = {
  primary: '#0E7C86',
  primaryPressed: '#0A5F67',
  primarySoft: '#E0F4F5',
  primarySoftPressed: '#C9EBED',
  // Text and icons on primarySoft: primary is only 4.34:1 there in light mode.
  onPrimarySoft: '#0A5F67',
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
  error: '#C03A3A',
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
  onPrimarySoft: '#3FC1CC',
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
