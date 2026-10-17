import { useTranslation } from 'react-i18next';
import { Keyboard, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useState } from 'react';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedButton } from '@/components/themed-button';
import { FormScrollView } from '@/components/form-scroll-view';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth-provider';
import { validateCredentials, AuthMode } from '@/lib/auth-validation';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function SignInScreen() {
  const { t } = useTranslation();
  const { signInWithPassword, signUp } = useAuth();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;

  const [mode, setMode] = useState<AuthMode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSignUp = mode === 'signUp';

  const switchMode = (next: AuthMode) => {
    if (next === mode) return;
    setMode(next);
    setError(null);
  };

  const handleSubmit = async () => {
    Keyboard.dismiss();
    const validationError = validateCredentials({ mode, email, password, confirmPassword });
    if (validationError) {
      setError(t(`auth.validation.${validationError}`));
      return;
    }

    setLoading(true);
    setError(null);

    const { error: authError } = isSignUp
      ? await signUp(email.trim(), password)
      : await signInWithPassword(email.trim(), password);

    setLoading(false);
    if (authError) {
      setError(t(isSignUp ? 'auth.signin.errorSignUp' : 'auth.signin.errorSignIn'));
    }
  };

  return (
    <Screen title={t(isSignUp ? 'auth.signin.tabSignUp' : 'auth.signin.tab')}>
      <FormScrollView contentContainerStyle={styles.scrollContent}>
        <ThemedView style={styles.container}>
        <ThemedView style={[styles.segment, { borderColor: theme.border }]}>
          <Pressable
            style={[styles.segmentItem, !isSignUp && { backgroundColor: theme.backgroundSelected }]}
            onPress={() => switchMode('signIn')}
            accessibilityRole="tab"
            accessibilityState={{ selected: !isSignUp }}
            accessibilityLabel={t('auth.signin.tab')}
          >
            <ThemedText variant={isSignUp ? 'muted' : 'label'}>{t('auth.signin.tab')}</ThemedText>
          </Pressable>
          <Pressable
            style={[styles.segmentItem, isSignUp && { backgroundColor: theme.backgroundSelected }]}
            onPress={() => switchMode('signUp')}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSignUp }}
            accessibilityLabel={t('auth.signin.tabSignUp')}
          >
            <ThemedText variant={isSignUp ? 'label' : 'muted'}>{t('auth.signin.tabSignUp')}</ThemedText>
          </Pressable>
        </ThemedView>

        <ThemedTextInput
          label={t('auth.signin.emailLabel')}
          placeholder={t('auth.signin.emailPlaceholder')}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
        />

        <ThemedTextInput
          label={t('auth.signin.passwordLabel')}
          placeholder={t('auth.signin.passwordPlaceholder')}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          textContentType={isSignUp ? 'newPassword' : 'password'}
          onSubmitEditing={isSignUp ? undefined : handleSubmit}
        />

        {isSignUp && (
          <ThemedTextInput
            label={t('auth.signin.confirmPasswordLabel')}
            placeholder={t('auth.signin.passwordPlaceholder')}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
          />
        )}

        {error && (
          <ThemedText variant="muted" style={[styles.error, { color: theme.danger }]}>
            {error}
          </ThemedText>
        )}

        <ThemedButton
          title={
            loading
              ? t('common.loading')
              : t(isSignUp ? 'auth.signin.submitSignUp' : 'auth.signin.submitSignIn')
          }
          onPress={handleSubmit}
          disabled={loading}
          fullWidth
        />

        {!isSignUp && (
          <Pressable
            onPress={() => router.push('/(auth)/forgot-password' as any)}
            accessibilityRole="button"
            accessibilityLabel={t('auth.signin.forgotPassword')}
            style={styles.link}
          >
            <ThemedText variant="muted" style={{ color: theme.primary }}>
              {t('auth.signin.forgotPassword')}
            </ThemedText>
          </Pressable>
        )}
        </ThemedView>
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.three,
    paddingTop: Spacing.two,
  },
  scrollContent: { flexGrow: 1 },
  segment: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Radius.md,
    overflow: 'hidden',
    marginBottom: Spacing.two,
  },
  segmentItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.two,
  },
  error: {
    textAlign: 'center',
  },
  link: {
    alignItems: 'center',
    paddingVertical: Spacing.two,
  },
});
