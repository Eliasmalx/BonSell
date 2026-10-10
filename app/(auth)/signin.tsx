import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Keyboard } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedButton } from '@/components/themed-button';
import { LoadingState } from '@/components/states';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth-provider';
import { useState } from 'react';

export default function SignInScreen() {
  const { t } = useTranslation();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!email.trim()) return;
    Keyboard.dismiss();
    setLoading(true);
    setError(null);

    const { error } = await signIn(email.trim());
    if (error) {
      setError(t('auth.signin.error', { defaultValue: error.message }));
    }
    setLoading(false);
  };

  return (
    <Screen title={t('auth.signin.title')}>
      <ThemedView style={styles.container}>
        <ThemedText variant="muted" style={styles.subtitle}>
          {t('auth.signin.subtitle')}
        </ThemedText>

        <ThemedTextInput
          label={t('auth.signin.emailLabel')}
          placeholder={t('auth.signin.emailPlaceholder')}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={error}
          onSubmitEditing={handleSubmit}
        />

        <ThemedButton
          title={loading ? t('common.loading') : t('auth.signin.sendLink')}
          onPress={handleSubmit}
          disabled={loading || !email.trim()}
          fullWidth
        />

        {error && <ThemedText variant="muted" style={styles.error}>{error}</ThemedText>}
      </ThemedView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.three,
    paddingTop: Spacing.two,
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: Spacing.two,
  },
  error: {
    textAlign: 'center',
    color: 'red',
  },
});