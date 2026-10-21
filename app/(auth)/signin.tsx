import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { FormScrollView } from '@/components/form-scroll-view';
import { PasswordInput } from '@/components/password-input';
import { PhoneSignIn } from '@/components/phone-sign-in';
import { ResendConfirmation } from '@/components/resend-confirmation';
import { Screen } from '@/components/screen';
import { ThemedButton } from '@/components/themed-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { authErrorKey, isEmailNotConfirmed } from '@/lib/auth-errors';
import { useAuth } from '@/lib/auth-provider';
import {
  MAX_EMAIL_LENGTH,
  MAX_PASSWORD_LENGTH,
  authLimits,
  validateCredentials,
  type AuthMode,
  type AuthValidationError,
} from '@/lib/auth-validation';
import { setPendingReturnTo } from '@/lib/return-to';
import { radius, spacing, useTheme } from '@/theme/tokens';

/** Which field shows each validation error. */
function errorField(error: AuthValidationError): 'email' | 'password' | 'confirm' {
  if (error.startsWith('email')) return 'email';
  return error === 'passwordMismatch' ? 'confirm' : 'password';
}

export default function SignInScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { signInWithPassword, signUp } = useAuth();
  // Set by screens that ask for an account (e.g. "Chat" on a listing): go back there afterwards.
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();

  const [method, setMethod] = useState<'email' | 'phone'>('email');
  const [mode, setMode] = useState<AuthMode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [fieldError, setFieldError] = useState<AuthValidationError | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);
  /** Email waiting for its confirmation link (after creating the account). */
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  useEffect(() => {
    setPendingReturnTo(returnTo);
  }, [returnTo]);

  const isSignUp = mode === 'signUp';

  const switchMethod = (next: 'email' | 'phone') => {
    setMethod(next);
    setFieldError(null);
    setServerError(null);
    setUnconfirmed(false);
  };

  const switchMode = (next: AuthMode) => {
    if (next === mode) return;
    setMode(next);
    setFieldError(null);
    setServerError(null);
    setUnconfirmed(false);
  };

  const handleSubmit = async () => {
    Keyboard.dismiss();
    const validationError = validateCredentials({ mode, email, password, confirmPassword });
    setFieldError(validationError);
    setServerError(null);
    setUnconfirmed(false);
    if (validationError) return;

    setLoading(true);
    const trimmedEmail = email.trim();
    if (isSignUp) {
      const { error, needsConfirmation } = await signUp(trimmedEmail, password);
      setLoading(false);
      if (error) {
        setServerError(t(authErrorKey(error, 'signUp')));
      } else if (needsConfirmation) {
        setPendingEmail(trimmedEmail);
      }
      // Without email confirmation the AuthGate takes over (onboarding).
      return;
    }

    const { error } = await signInWithPassword(trimmedEmail, password);
    setLoading(false);
    if (error) {
      setServerError(t(authErrorKey(error, 'signIn')));
      setUnconfirmed(isEmailNotConfirmed(error));
    }
  };

  const messageFor = (field: 'email' | 'password' | 'confirm') =>
    fieldError && errorField(fieldError) === field
      ? t(`auth.validation.${fieldError}`, authLimits)
      : null;

  if (pendingEmail) {
    return (
      <Screen title={t('auth.confirm.title')}>
        <View style={styles.container}>
          <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="mail-unread-outline" size={36} color={colors.primary} />
          </View>
          <ThemedText variant="body">{t('auth.confirm.body', { email: pendingEmail })}</ThemedText>
          <ThemedText variant="bodySmall">{t('auth.confirm.spamHint')}</ThemedText>
          <ResendConfirmation email={pendingEmail} />
          <ThemedButton
            title={t('auth.confirm.backToSignIn')}
            onPress={() => {
              setPendingEmail(null);
              setMode('signIn');
              setPassword('');
              setConfirmPassword('');
            }}
            variant="outline"
            fullWidth
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      title={
        method === 'phone'
          ? t('auth.signin.tab')
          : t(isSignUp ? 'auth.signin.tabSignUp' : 'auth.signin.tab')
      }
    >
      <FormScrollView contentContainerStyle={styles.container}>
        {/* Two independent ways in: email + password, or phone + SMS code. */}
        <View style={styles.methods} accessibilityRole="radiogroup">
          {(['email', 'phone'] as const).map((option) => {
            const selected = method === option;
            return (
              <Pressable
                key={option}
                onPress={() => switchMethod(option)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                style={[
                  styles.method,
                  {
                    borderColor: selected ? colors.primary : colors.border,
                    backgroundColor: selected ? colors.primarySoft : 'transparent',
                  },
                ]}
              >
                <Ionicons
                  name={option === 'email' ? 'mail-outline' : 'phone-portrait-outline'}
                  size={18}
                  color={selected ? colors.primary : colors.textSecondary}
                />
                <ThemedText
                  variant="label"
                  style={{ color: selected ? colors.onPrimarySoft : colors.textSecondary }}
                >
                  {t(option === 'email' ? 'auth.methodEmail' : 'auth.methodPhone')}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

        {method === 'phone' ? (
          <PhoneSignIn />
        ) : (
          <>
            <View
              style={[styles.segment, { borderColor: colors.border }]}
              accessibilityRole="tablist"
            >
              {(['signIn', 'signUp'] as const).map((tab) => {
                const selected = mode === tab;
                const label = t(tab === 'signIn' ? 'auth.signin.tab' : 'auth.signin.tabSignUp');
                return (
                  <Pressable
                    key={tab}
                    style={[
                      styles.segmentItem,
                      selected && { backgroundColor: colors.primarySoft },
                    ]}
                    onPress={() => switchMode(tab)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    accessibilityLabel={label}
                  >
                    <ThemedText
                      variant="label"
                      style={{ color: selected ? colors.onPrimarySoft : colors.textSecondary }}
                    >
                      {label}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>

            <View>
              <ThemedTextInput
                label={t('auth.signin.emailLabel')}
                placeholder={t('auth.signin.emailPlaceholder')}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType={isSignUp ? 'username' : 'emailAddress'}
                maxLength={MAX_EMAIL_LENGTH}
                error={messageFor('email')}
              />
            </View>

            <View>
              <PasswordInput
                purpose={isSignUp ? 'new' : 'current'}
                label={t('auth.signin.passwordLabel')}
                placeholder={t('auth.signin.passwordPlaceholder')}
                value={password}
                onChangeText={setPassword}
                maxLength={MAX_PASSWORD_LENGTH}
                onSubmitEditing={isSignUp ? undefined : () => void handleSubmit()}
                error={messageFor('password')}
              />
              {isSignUp && !messageFor('password') ? (
                <ThemedText variant="bodySmall" style={styles.hint}>
                  {t('auth.passwordRules', authLimits)}
                </ThemedText>
              ) : null}
            </View>

            {isSignUp ? (
              <View>
                <PasswordInput
                  purpose="new"
                  label={t('auth.signin.confirmPasswordLabel')}
                  placeholder={t('auth.signin.passwordPlaceholder')}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  maxLength={MAX_PASSWORD_LENGTH}
                  onSubmitEditing={() => void handleSubmit()}
                  error={messageFor('confirm')}
                />
              </View>
            ) : null}

            {serverError ? (
              <View
                style={[styles.message, { borderColor: colors.error }]}
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
              >
                <ThemedText style={{ color: colors.error }}>{serverError}</ThemedText>
                {unconfirmed ? <ResendConfirmation email={email.trim()} /> : null}
              </View>
            ) : null}

            <ThemedButton
              title={
                loading
                  ? t('common.loading')
                  : t(isSignUp ? 'auth.signin.submitSignUp' : 'auth.signin.submitSignIn')
              }
              onPress={() => void handleSubmit()}
              disabled={loading}
              fullWidth
            />

            {!isSignUp ? (
              <Pressable
                onPress={() => router.push('/(auth)/forgot-password' as any)}
                accessibilityRole="button"
                style={styles.link}
              >
                <ThemedText variant="label" style={{ color: colors.primary }}>
                  {t('auth.signin.forgotPassword')}
                </ThemedText>
              </Pressable>
            ) : null}
          </>
        )}

        <ThemedText variant="bodySmall" style={styles.legalNotice}>
          <Trans
            i18nKey="legal.consent"
            components={{
              terms: (
                <ThemedText
                  variant="bodySmall"
                  accessibilityRole="link"
                  onPress={() => router.push('/terms')}
                  style={[styles.legalLink, { color: colors.primary }]}
                />
              ),
              privacy: (
                <ThemedText
                  variant="bodySmall"
                  accessibilityRole="link"
                  onPress={() => router.push('/privacy')}
                  style={[styles.legalLink, { color: colors.primary }]}
                />
              ),
            }}
          />
        </ThemedText>
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.three, paddingTop: spacing.two },
  methods: { flexDirection: 'row', gap: spacing.two },
  method: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.one,
    paddingHorizontal: spacing.two,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  segment: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: radius.md,
    overflow: 'hidden',
    marginBottom: spacing.two,
  },
  segmentItem: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.two,
  },
  hint: { marginTop: spacing.one },
  message: { borderWidth: 1, borderRadius: radius.md, padding: spacing.three, gap: spacing.two },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginVertical: spacing.two,
  },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  legalNotice: { textAlign: 'center', marginTop: spacing.two },
  legalLink: { textDecorationLine: 'underline' },
});
