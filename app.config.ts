import type { ConfigContext, ExpoConfig } from 'expo/config';

import { darkColors, lightColors } from './src/theme/colors.ts';

/**
 * Extends app.json with values that come from the design tokens, so brand
 * colors are never duplicated as hex literals in the native config.
 */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? 'bon trato',
  slug: config.slug ?? 'bonsell',
  android: {
    ...config.android,
    adaptiveIcon: {
      ...config.android?.adaptiveIcon,
      backgroundColor: lightColors.primary,
    },
  },
  plugins: [
    ...(config.plugins ?? []),
    [
      'expo-splash-screen',
      {
        image: './assets/brand/generated/splash-mark-light.png',
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: lightColors.background,
        dark: {
          image: './assets/brand/generated/splash-mark-dark.png',
          backgroundColor: darkColors.background,
        },
        // Android 12+ masks the splash icon to a 192dp circle. The mark's farthest
        // point (rounded corner) is 0.614 x its side, so it must stay <= 156dp to
        // keep its shape intact.
        android: {
          imageWidth: 150,
        },
      },
    ],
  ],
});
