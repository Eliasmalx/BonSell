import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useState } from 'react';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedButton } from '@/components/themed-button';
import { Colors, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth-provider';
import { validatePasswordConfirmation } from '@/lib/auth-validation';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function ResetPasswordScreen() {
  const { t } = useTranslation();
  const { updatePassword, endRecovery, signOut } = useAuth();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    Keyboard.dismiss();
    const validationError = validatePasswordConfirmation(password, confirmPassword);
    if (validationError) {
      setError(t(`auth.validation.${validationError}`));
      return;
    }

    setLoading(true);
    setError(null);

    const { error: authError } = await updatePassword(password);
    setLoading(false);

    if (authError) {
      setError(t('auth.reset.error'));
      return;
    }

    // The AuthGate redirects into the app once recovery mode ends.
    endRecovery();
  };

  const handleCancel = async () => {
    await signOut();
    endRecovery();
    router.replace('/(auth)/signin' as any);
  };

  return (
    <Screen title={t('auth.reset.title')}>
      <ThemedView style={styles.container}>
        <ThemedText variant="muted" style={styles.body}>
          {t('auth.reset.subtitle')}
        </ThemedText>

        <ThemedTextInput
          label={t('auth.reset.newPassword')}
          placeholder={t('auth.signin.passwordPlaceholder')}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
        />

        <ThemedTextInput
          label={t('auth.reset.confirmPassword')}
          placeholder={t('auth.signin.passwordPlaceholder')}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
        />

        {error && (
          <ThemedText variant="muted" style={[styles.error, { color: theme.danger }]}>
            {error}
          </ThemedText>
        )}

        <ThemedButton
          title={loading ? t('common.loading') : t('auth.reset.submit')}
          onPress={handleSubmit}
          disabled={loading}
          fullWidth
        />

        <ThemedButton
          title={t('auth.reset.cancel')}
          onPress={handleCancel}
          disabled={loading}
          variant="outline"
          fullWidth
        />
      </ThemedView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.three,
    paddingTop: Spacing.two,
  },
  body: {
    marginBottom: Spacing.two,
  },
  error: {
    textAlign: 'center',
  },
  link: {
    alignItems: 'center',
    paddingVertical: Spacing.two,
  },
});