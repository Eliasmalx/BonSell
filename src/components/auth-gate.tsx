import { usePathname, useRouter, useSegments, type Href } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ErrorState, LoadingState } from '@/components/states';
import { useAuth } from '@/lib/auth-provider';
import { signInHref, takePendingReturnTo } from '@/lib/return-to';
import { isLegalRoute, isPublicRoute } from '@/lib/routing';
import { useTheme } from '@/theme/tokens';

/**
 * Sends each visitor to the screen their auth state allows: password recovery,
 * sign-in for protected routes, onboarding on the first sign-in, and back to
 * where they were asked to sign in afterwards.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const { loading, user, onboardingCompleted, recoveryMode, authCheckFailed, retryAuthCheck } =
    useAuth();
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const segments = useSegments();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;
    const inAuth = segments[0] === '(auth)';
    const authSegment = segments[1] as string | undefined;
    const isAuthenticated = !!user;

    // Password recovery takes priority: the user holds a temporary session and
    // must set a new password before entering the app.
    if (recoveryMode) {
      if (!(inAuth && authSegment === 'reset-password')) {
        router.replace('/(auth)/reset-password');
      }
      return;
    }

    if (!isAuthenticated) {
      // Anyone can browse the public routes without an account.
      if (isPublicRoute(segments)) return;
      if (!inAuth || authSegment === 'onboarding') {
        // Come back to the protected page after signing in.
        router.replace(signInHref(inAuth ? null : pathname));
      }
      return;
    }

    // Force onboarding on the first sign in (the legal pages stay readable).
    if (!onboardingCompleted) {
      if (isLegalRoute(segments)) return;
      if (!(inAuth && authSegment === 'onboarding')) {
        router.replace('/(auth)/onboarding');
      }
      return;
    }

    if (inAuth) {
      // Back to where the visitor was asked to sign in, or the home feed.
      router.replace((takePendingReturnTo() as Href | null) ?? '/(tabs)');
    }
  }, [loading, user, onboardingCompleted, recoveryMode, segments, pathname, router]);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {authCheckFailed ? (
          <ErrorState
            icon="cloud-offline-outline"
            title={t('auth.checkFailed.title')}
            description={t('auth.checkFailed.description')}
            actionLabel={t('common.retry')}
            onAction={retryAuthCheck}
          />
        ) : (
          <LoadingState />
        )}
      </View>
    );
  }

  return <>{children}</>;
}
