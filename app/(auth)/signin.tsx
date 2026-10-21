import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { FormScrollView } from '@/components/form-scroll-view';
import { PhoneSignIn } from '@/components/phone-sign-in';
import { Screen } from '@/components/screen';
import { AuthMethodPicker, type AuthMethod } from '@/features/auth/components/auth-method-picker';
import { ConfirmEmailNotice } from '@/features/auth/components/confirm-email-notice';
import { EmailAuthForm } from '@/features/auth/components/email-auth-form';
import { LegalConsent } from '@/features/auth/components/legal-consent';
import { useEmailAuth } from '@/features/auth/hooks/use-email-auth';
import type { AuthMode } from '@/lib/auth-validation';
import { setPendingReturnTo } from '@/lib/return-to';
import { spacing } from '@/theme/tokens';

export default function SignInScreen() {
  const { t } = useTranslation();
  // Set by screens that ask for an account (e.g. "Chat" on a listing): go back there afterwards.
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  useEffect(() => {
    setPendingReturnTo(returnTo);
  }, [returnTo]);

  const [method, setMethod] = useState<AuthMethod>('email');
  const [mode, setMode] = useState<AuthMode>('signIn');
  /** Email waiting for its confirmation link (after creating the account). */
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const auth = useEmailAuth(mode, setPendingEmail);

  if (pendingEmail) {
    return (
      <Screen title={t('auth.confirm.title')}>
        <ConfirmEmailNotice
          email={pendingEmail}
          onBack={() => {
            setPendingEmail(null);
            setMode('signIn');
            auth.clearPasswords();
          }}
        />
      </Screen>
    );
  }

  const title =
    method === 'email' && mode === 'signUp' ? t('auth.signin.tabSignUp') : t('auth.signin.tab');

  return (
    <Screen title={title}>
      <FormScrollView contentContainerStyle={styles.container}>
        <AuthMethodPicker
          value={method}
          onChange={(next) => {
            setMethod(next);
            auth.clearErrors();
          }}
        />
        {method === 'phone' ? (
          <PhoneSignIn />
        ) : (
          <EmailAuthForm
            mode={mode}
            onModeChange={(next) => {
              if (next === mode) return;
              setMode(next);
              auth.clearErrors();
            }}
            auth={auth}
          />
        )}
        <LegalConsent />
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.three, paddingTop: spacing.two },
});
