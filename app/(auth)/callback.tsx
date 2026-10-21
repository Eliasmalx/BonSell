import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { LoadingState } from '@/components/states';
import { ThemedButton } from '@/components/themed-button';
import { ThemedText } from '@/components/themed-text';
import { useSupabase } from '@/lib/supabase';
import { spacing, useTheme } from '@/theme/tokens';

type CallbackParams = {
  code?: string;
  /** Added by the app to the redirect URL: which email link this is. */
  type?: 'signup' | 'recovery';
  error?: string;
  error_code?: string;
};

/**
 * Landing page of the email links (sign-up confirmation, password recovery).
 * On success the AuthGate redirects to onboarding, the reset form or the app.
 */
export default function CallbackScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const supabase = useSupabase();
  const {
    code,
    type,
    error: errorParam,
    error_code: errorCode,
  } = useLocalSearchParams<CallbackParams>();
  const hasCode = Boolean(code) && !errorParam;
  const [exchangeFailed, setExchangeFailed] = useState(false);

  useEffect(() => {
    if (!supabase || !hasCode) return;
    let active = true;
    supabase.auth.exchangeCodeForSession(code as string).then(({ error }) => {
      if (active && error) setExchangeFailed(true);
    });
    return () => {
      active = false;
    };
  }, [code, hasCode, supabase]);

  if (hasCode && !exchangeFailed) {
    return (
      <Screen>
        <LoadingState message={t('auth.callback.title')} />
      </Screen>
    );
  }

  // The session can only be created on the device that asked for the link
  // (PKCE). Opened elsewhere, a sign-up link has still confirmed the email.
  const confirmedElsewhere = type === 'signup' && hasCode && exchangeFailed;
  const expired = errorCode === 'otp_expired';
  const message = confirmedElsewhere
    ? t('auth.callback.confirmedSignIn')
    : expired
      ? t(type === 'recovery' ? 'auth.callback.recoveryExpired' : 'auth.callback.expired')
      : t('auth.callback.error');

  return (
    <Screen>
      <View style={styles.container}>
        <Ionicons
          name={confirmedElsewhere ? 'checkmark-circle-outline' : 'alert-circle-outline'}
          size={48}
          color={confirmedElsewhere ? colors.primary : colors.textSecondary}
        />
        <ThemedText variant="body" style={styles.message} accessibilityRole="alert">
          {message}
        </ThemedText>
        <ThemedButton
          title={
            expired && type === 'recovery' ? t('auth.forgot.send') : t('auth.confirm.backToSignIn')
          }
          onPress={() =>
            router.replace(
              (expired && type === 'recovery'
                ? '/(auth)/forgot-password'
                : '/(auth)/signin') as any,
            )
          }
          fullWidth
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.three,
    padding: spacing.four,
  },
  message: { textAlign: 'center' },
});
