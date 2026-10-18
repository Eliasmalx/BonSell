import type { LayoutMode } from '@/hooks/use-responsive-layout';
import { spacing } from '@/theme/tokens';

export type HomeGrid = {
  columns: number;
  /** Same gap between columns and between rows. */
  gap: number;
  /** Horizontal padding of the scroll content; centers it within maxContentWidth. */
  sidePadding: number;
};

/** Wide desktops fit a fourth column without cards getting too small. */
const FOUR_COLUMNS_MIN_WIDTH = 1280;

/**
 * Horizontal padding that centers content within maxContentWidth when a
 * scroll view spans the full window (so its side gutters scroll too).
 */
export function getCenteredSidePadding(
  width: number,
  horizontalPadding: number,
  maxContentWidth: number,
): number {
  return horizontalPadding + Math.max(0, (width - maxContentWidth) / 2);
}

/**
 * Listing grid of the home feed. The list spans the full window (so the whole
 * page scrolls, including the side gutters on desktop) and pads its content to
 * the same centered column as the rest of the app.
 */
export function getHomeGrid(
  width: number,
  mode: LayoutMode,
  horizontalPadding: number,
  maxContentWidth: number,
): HomeGrid {
  const columns =
    mode === 'desktop' ? (width >= FOUR_COLUMNS_MIN_WIDTH ? 4 : 3) : mode === 'tablet' ? 3 : 2;
  const gap = mode === 'desktop' ? spacing.four : spacing.three;
  const sidePadding = getCenteredSidePadding(width, horizontalPadding, maxContentWidth);
  return { columns, gap, sidePadding };
}
