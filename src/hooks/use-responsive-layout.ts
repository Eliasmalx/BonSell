import { useWindowDimensions } from 'react-native';

import { Breakpoints, MaxContentWidth, Spacing } from '@/constants/theme';

export type LayoutMode = 'mobile' | 'tablet' | 'desktop';

export function useResponsiveLayout() {
  const { width } = useWindowDimensions();
  const mode: LayoutMode =
    width > Breakpoints.desktop
      ? 'desktop'
      : width >= Breakpoints.tablet
        ? 'tablet'
        : 'mobile';

  const horizontalPadding =
    mode === 'desktop' ? Spacing.five : mode === 'tablet' ? Spacing.four : Spacing.three;

  return {
    width,
    mode,
    isDesktop: mode === 'desktop',
    isMobile: mode === 'mobile',
    horizontalPadding,
    maxContentWidth: MaxContentWidth,
  } as const;
}
