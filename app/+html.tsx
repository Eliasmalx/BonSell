import { ScrollViewStyleReset } from 'expo-router/html';
import { type PropsWithChildren } from 'react';

import en from '@/i18n/locales/en.json';
import { darkColors, lightColors } from '@/theme/colors';

// The brand name is identical in every locale, so the static shell uses en.
const appName = en.common.appName;

// Paints the theme background before the app (and its fonts) load, so web never
// flashes white in dark mode.
const backgroundCss = `
body { background-color: ${lightColors.background}; }
@media (prefers-color-scheme: dark) {
  body { background-color: ${darkColors.background}; }
}`;

/** Static HTML shell for web (expo-router `web.output: "static"`). */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <title>{appName}</title>
        <meta name="description" content={en.brand.tagline} />
        <meta name="application-name" content={appName} />
        <meta name="apple-mobile-web-app-title" content={appName} />
        <meta
          name="theme-color"
          media="(prefers-color-scheme: light)"
          content={lightColors.primary}
        />
        <meta
          name="theme-color"
          media="(prefers-color-scheme: dark)"
          content={darkColors.background}
        />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: backgroundCss }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
