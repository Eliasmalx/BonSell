/** The privacy policy and terms: readable by anyone, also during onboarding. */
export function isLegalRoute(segments: readonly string[]): boolean {
  return segments[0] === 'privacy' || segments[0] === 'terms';
}

/**
 * Routes a signed-out visitor may open without an account: the home feed, the
 * listing detail, public seller profiles, the tabs that render their own
 * "sign in" prompt, the legal pages, and the not-found page (a broken link
 * should say so instead of asking to sign in).
 */
export function isPublicRoute(segments: readonly string[]): boolean {
  if (segments[0] === '+not-found' || isLegalRoute(segments)) return true;
  if (segments[0] !== '(tabs)') return false;
  const tab = segments[1];
  return (
    tab === undefined ||
    tab === 'listing' ||
    tab === 'user' ||
    tab === 'favorites' ||
    tab === 'chat'
  );
}

// `expo run:android|ios` opens the app with `<scheme>://expo-development-client/?url=…`.
// It is a dev-tooling URL, not an app route.
const DEV_LAUNCH_URL = /^(?:[a-z][\w+.-]*:)?\/*expo-development-client(?:[/?#]|$)/i;

/** Maps incoming system URLs to app paths (used by app/+native-intent.tsx). */
export function rewriteSystemPath(path: string): string {
  return DEV_LAUNCH_URL.test(path) ? '/' : path;
}
