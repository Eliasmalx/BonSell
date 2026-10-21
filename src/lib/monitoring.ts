import * as Sentry from '@sentry/react-native';

/**
 * Crash and error reporting (Sentry). Off when EXPO_PUBLIC_SENTRY_DSN is empty
 * and in development builds. No personal data is attached: no user id, email,
 * IP address or request bodies (see the privacy policy).
 */
export function initMonitoring(): void {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  if (!dsn) return;
  Sentry.init({
    dsn,
    enabled: !__DEV__,
    environment: __DEV__ ? 'development' : 'production',
    sendDefaultPii: false,
    tracesSampleRate: 0,
  });
}

/** Wraps the root component so render crashes are reported. */
export const withMonitoring = Sentry.wrap;

/**
 * Logs a handled error and reports it. `context` says what failed, e.g.
 * "Fetch listings". Supabase errors are plain objects, so they are turned into
 * an Error that keeps their message and code.
 */
export function reportError(context: string, error: unknown): void {
  console.error(`${context} error:`, error);
  const exception =
    error instanceof Error
      ? error
      : new Error(
          typeof error === 'object' && error !== null && 'message' in error
            ? String((error as { message: unknown }).message)
            : String(error),
        );
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : undefined;
  Sentry.captureException(exception, { tags: { context, ...(code ? { code } : {}) } });
}
