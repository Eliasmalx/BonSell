import { useWindowDimensions } from 'react-native';
import { breakpoints, maxContentWidth, spacing } from '@/theme/tokens';


export type LayoutMode = 'mobile' | 'tablet' | 'desktop';

export function useResponsiveLayout() {
  const { width } = useWindowDimensions();
  const mode: LayoutMode =
    width > breakpoints.desktop
      ? 'desktop'
      : width >= breakpoints.tablet
        ? 'tablet'
        : 'mobile';

  const horizontalPadding =
    mode === 'desktop' ? spacing.five : mode === 'tablet' ? spacing.four : spacing.three;

  return {
    width,
    mode,
    isDesktop: mode === 'desktop',
    isMobile: mode === 'mobile',
    horizontalPadding,
    maxContentWidth: maxContentWidth,
  } as const;
}
