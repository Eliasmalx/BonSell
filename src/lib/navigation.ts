import { router, type Href } from 'expo-router';

/**
 * Goes back when there is a screen to go back to; otherwise (e.g. a page opened
 * from a direct URL on the web) replaces the current screen with `fallback`.
 */
export function goBackOr(fallback: Href = '/(tabs)'): void {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(fallback);
  }
}
