import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import LogoDark from '../../assets/brand/logo-dark-cropped.svg';
import LogoLight from '../../assets/brand/logo-light-cropped.svg';
import MarkDark from '../../assets/brand/icon-mark-dark.svg';
import MarkLight from '../../assets/brand/icon-mark.svg';
import { useTheme } from '@/theme/tokens';

export type LogoVariant = 'full' | 'mark';

/** Width / height of each asset's viewBox; never change it, it would stretch the logo. */
export const LOGO_ASPECT_RATIO: Record<LogoVariant, number> = {
  full: 404 / 110,
  mark: 1,
};

/** Minimum rendered width in px (brand rule). */
export const LOGO_MIN_WIDTH: Record<LogoVariant, number> = {
  full: 120,
  mark: 24,
};

const assets = {
  full: { light: LogoLight, dark: LogoDark },
  mark: { light: MarkLight, dark: MarkDark },
} as const;

type LogoProps = {
  variant?: LogoVariant;
  /** Rendered height in px. Raised if needed to respect the minimum width. */
  height?: number;
  /** Wrapper positioning only (margins, alignment). Never size or recolor the logo here. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /**
   * Hide it from assistive tech when it only decorates (e.g. a missing-photo
   * placeholder inside a card that already has its own label).
   */
  decorative?: boolean;
};

/** Size of the logo after applying the minimum-width rule. */
export function logoSize(variant: LogoVariant, height: number) {
  const ratio = LOGO_ASPECT_RATIO[variant];
  const width = Math.max(height * ratio, LOGO_MIN_WIDTH[variant]);
  return { width, height: width / ratio };
}

/**
 * Brand logo from assets/brand/, light or dark per the active theme.
 * Adds clear space of 1/4 of the mark height on every side. In both variants
 * the mark fills the full asset height, so that is a quarter of `height`.
 */
export function Logo({
  variant = 'full',
  height = 32,
  style,
  testID,
  decorative = false,
}: LogoProps) {
  const { t } = useTranslation();
  const { scheme } = useTheme();
  const size = logoSize(variant, height);
  const Asset = assets[variant][scheme];

  return (
    <View
      {...(decorative
        ? { 'aria-hidden': true }
        : {
            accessible: true,
            accessibilityRole: 'image' as const,
            accessibilityLabel: t('brand.logoLabel'),
          })}
      testID={testID}
      style={[styles.container, { padding: size.height / 4 }, style]}
    >
      {/* The accessible wrapper already groups the SVG; RN-only a11y props on the SVG
          would leak to the DOM <svg> on web and trigger React warnings. */}
      <Asset width={size.width} height={size.height} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
  },
});
