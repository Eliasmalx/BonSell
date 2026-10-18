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
      },
    ],
  ],
});
