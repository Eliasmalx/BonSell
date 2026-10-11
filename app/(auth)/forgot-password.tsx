import { useTranslation } from 'react-i18next';
import { Keyboard, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useState } from 'react';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedButton } from '@/components/themed-button';
import { Colors, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth-provider';
import { validateEmail } from '@/lib/auth-validation';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const { resetPassword } = useAuth();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async () => {
    Keyboard.dismiss();
    const validationError = validateEmail(email);
    if (validationError) {
      setError(t(`auth.validation.${validationError}`));
      return;
    }

    setLoading(true);
    setError(null);

    const { error: authError } = await resetPassword(email.trim());
    setLoading(false);

    if (authError) {
      setError(t('auth.forgot.error'));
      return;
    }
    setSent(true);
  };

  if (sent) {
    return (
      <Screen title={t('auth.forgot.sentTitle')}>
        <ThemedView style={styles.container}>
          <ThemedText variant="muted" style={styles.body}>
            {t('auth.forgot.sentBody', { email: email.trim() })}
          </ThemedText>
          <ThemedButton
            title={t('auth.forgot.backToSignIn')}
            onPress={() => router.replace('/(auth)/signin' as any)}
            variant="outline"
            fullWidth
          />
        </ThemedView>
      </Screen>
    );
  }

  return (
    <Screen title={t('auth.forgot.title')}>
      <ThemedView style={styles.container}>
        <ThemedText variant="muted" style={styles.body}>
          {t('auth.forgot.subtitle')}
        </ThemedText>

        <ThemedTextInput
          label={t('auth.forgot.emailLabel')}
          placeholder={t('auth.signin.emailPlaceholder')}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
        />

        {error && (
          <ThemedText variant="muted" style={[styles.error, { color: theme.danger }]}>
            {error}
          </ThemedText>
        )}

        <ThemedButton
          title={loading ? t('common.loading') : t('auth.forgot.send')}
          onPress={handleSubmit}
          disabled={loading}
          fullWidth
        />

        <Pressable
          onPress={() => router.replace('/(auth)/signin' as any)}
          accessibilityRole="button"
          accessibilityLabel={t('auth.forgot.backToSignIn')}
          style={styles.link}
        >
          <ThemedText variant="muted" style={{ color: theme.primary }}>
            {t('auth.forgot.backToSignIn')}
          </ThemedText>
        </Pressable>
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