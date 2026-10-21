import type { Href } from 'expo-router';

/**
 * Where to go after signing in, so tapping "Chat" on a listing, signing in and
 * finishing onboarding lands back on that listing instead of the home feed.
 */

/** Accepts only in-app paths: "/listing/1" yes; "//evil.com", "https://…" or auth screens no. */
export function sanitizeReturnTo(value: unknown): string | null {
  const path = Array.isArray(value) ? value[0] : value;
  if (typeof path !== 'string') return null;
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return null;
  if (
    /^\/(\(auth\)|signin|onboarding|callback|forgot-password|reset-password)(\/|\?|$)/.test(path)
  ) {
    return null;
  }
  return path;
}

/** Sign-in screen link that comes back to `returnTo` afterwards. */
export function signInHref(returnTo?: string | null) {
  const safe = sanitizeReturnTo(returnTo);
  return {
    pathname: '/(auth)/signin' as const,
    params: safe ? { returnTo: safe } : {},
  };
}

// Kept in memory between the sign-in screen and the redirect after sign-in or
// onboarding (a reload simply falls back to the home feed).
let pending: string | null = null;

export function setPendingReturnTo(value: unknown): void {
  pending = sanitizeReturnTo(value);
}

/**
 * Returns the pending destination once, then forgets it. It went through
 * sanitizeReturnTo, so it is an in-app path the router can open.
 */
export function takePendingReturnTo(): Href | null {
  const next = pending;
  pending = null;
  return next as Href | null;
}
