import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { PasswordInput } from '@/components/password-input';
import { ResendConfirmation } from '@/components/resend-confirmation';
import { ThemedButton } from '@/components/themed-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { AuthModeTabs } from '@/features/auth/components/auth-mode-tabs';
import type { useEmailAuth } from '@/features/auth/hooks/use-email-auth';
import {
  MAX_EMAIL_LENGTH,
  MAX_PASSWORD_LENGTH,
  authLimits,
  type AuthMode,
} from '@/lib/auth-validation';
import { radius, spacing, useTheme } from '@/theme/tokens';

type EmailAuthFormProps = {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  auth: ReturnType<typeof useEmailAuth>;
};

/** Email + password form: sign in, or create an account with a confirmed password. */
export function EmailAuthForm({ mode, onModeChange, auth }: EmailAuthFormProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const isSignUp = mode === 'signUp';

  return (
    <>
      <AuthModeTabs value={mode} onChange={onModeChange} />
      <ThemedTextInput
        label={t('auth.signin.emailLabel')}
        placeholder={t('auth.signin.emailPlaceholder')}
        value={auth.email}
        onChangeText={auth.setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType={isSignUp ? 'username' : 'emailAddress'}
        maxLength={MAX_EMAIL_LENGTH}
        error={auth.messageFor('email')}
      />
      <View>
        <PasswordInput
          purpose={isSignUp ? 'new' : 'current'}
          label={t('auth.signin.passwordLabel')}
          placeholder={t('auth.signin.passwordPlaceholder')}
          value={auth.password}
          onChangeText={auth.setPassword}
          maxLength={MAX_PASSWORD_LENGTH}
          onSubmitEditing={isSignUp ? undefined : auth.submit}
          error={auth.messageFor('password')}
        />
        {isSignUp && !auth.messageFor('password') ? (
          <ThemedText variant="bodySmall" style={styles.hint}>
            {t('auth.passwordRules', authLimits)}
          </ThemedText>
        ) : null}
      </View>
      {isSignUp ? (
        <PasswordInput
          purpose="new"
          label={t('auth.signin.confirmPasswordLabel')}
          placeholder={t('auth.signin.passwordPlaceholder')}
          value={auth.confirmPassword}
          onChangeText={auth.setConfirmPassword}
          maxLength={MAX_PASSWORD_LENGTH}
          onSubmitEditing={auth.submit}
          error={auth.messageFor('confirm')}
        />
      ) : null}

      {auth.serverError ? (
        <View
          style={[styles.message, { borderColor: colors.error }]}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <ThemedText style={{ color: colors.error }}>{auth.serverError}</ThemedText>
          {auth.unconfirmed ? <ResendConfirmation email={auth.email.trim()} /> : null}
        </View>
      ) : null}

      <ThemedButton
        title={
          auth.loading
            ? t('common.loading')
            : t(isSignUp ? 'auth.signin.submitSignUp' : 'auth.signin.submitSignIn')
        }
        onPress={auth.submit}
        disabled={auth.loading}
        fullWidth
      />

      {!isSignUp ? (
        <Pressable
          onPress={() => router.push('/(auth)/forgot-password')}
          accessibilityRole="button"
          style={styles.link}
        >
          <ThemedText variant="label" style={{ color: colors.primary }}>
            {t('auth.signin.forgotPassword')}
          </ThemedText>
        </Pressable>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  hint: { marginTop: spacing.one },
  message: { borderWidth: 1, borderRadius: radius.md, padding: spacing.three, gap: spacing.two },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
