import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { FormScrollView } from '@/components/form-scroll-view';
import { Screen } from '@/components/screen';
import { ThemedButton } from '@/components/themed-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { authErrorKey } from '@/lib/auth-errors';
import { useAuth } from '@/lib/auth-provider';
import { MAX_EMAIL_LENGTH, authLimits, validateEmail } from '@/lib/auth-validation';
import { radius, spacing, useTheme } from '@/theme/tokens';

export default function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { resetPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async () => {
    Keyboard.dismiss();
    const validationError = validateEmail(email);
    setFieldError(validationError ? t(`auth.validation.${validationError}`, authLimits) : null);
    setServerError(null);
    if (validationError) return;

    setLoading(true);
    const { error } = await resetPassword(email.trim());
    setLoading(false);
    if (error) {
      setServerError(t(authErrorKey(error, 'forgot')));
      return;
    }
    setSent(true);
  };

  const backToSignIn = () => router.replace('/(auth)/signin' as any);

  if (sent) {
    return (
      <Screen title={t('auth.forgot.sentTitle')}>
        <View style={styles.container}>
          <ThemedText>{t('auth.forgot.sentBody', { email: email.trim() })}</ThemedText>
          <ThemedText variant="bodySmall">{t('auth.confirm.spamHint')}</ThemedText>
          <ThemedButton
            title={t('auth.forgot.backToSignIn')}
            onPress={backToSignIn}
            variant="outline"
            fullWidth
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen title={t('auth.forgot.title')}>
      <FormScrollView contentContainerStyle={styles.container}>
        <ThemedText variant="bodySmall">{t('auth.forgot.subtitle')}</ThemedText>
        <View>
          <ThemedTextInput
            label={t('auth.forgot.emailLabel')}
            placeholder={t('auth.signin.emailPlaceholder')}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            maxLength={MAX_EMAIL_LENGTH}
            onSubmitEditing={() => void handleSubmit()}
            error={fieldError}
          />
        </View>
        {serverError ? (
          <View
            style={[styles.message, { borderColor: colors.error }]}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            <ThemedText style={{ color: colors.error }}>{serverError}</ThemedText>
          </View>
        ) : null}
        <ThemedButton
          title={loading ? t('common.loading') : t('auth.forgot.send')}
          onPress={() => void handleSubmit()}
          disabled={loading}
          fullWidth
        />
        <Pressable onPress={backToSignIn} accessibilityRole="button" style={styles.link}>
          <ThemedText variant="label" style={{ color: colors.primary }}>
            {t('auth.forgot.backToSignIn')}
          </ThemedText>
        </Pressable>
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.three, paddingTop: spacing.two },
  message: { borderWidth: 1, borderRadius: radius.md, padding: spacing.three },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
