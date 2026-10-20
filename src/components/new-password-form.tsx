import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, View } from 'react-native';

import { PasswordInput } from '@/components/password-input';
import { ThemedButton } from '@/components/themed-button';
import { ThemedText } from '@/components/themed-text';
import { authErrorKey } from '@/lib/auth-errors';
import {
  MAX_PASSWORD_LENGTH,
  authLimits,
  validatePasswordConfirmation,
} from '@/lib/auth-validation';
import { radius, spacing, useTheme } from '@/theme/tokens';
import type { AuthError } from '@supabase/supabase-js';

type NewPasswordFormProps = {
  labels: { password: string; confirm: string; submit: string };
  /** Saves the password; resolves with Supabase's error, if any. */
  onSave: (password: string) => Promise<{ error: AuthError | null }>;
  /** Called after a successful save. */
  onSaved: () => void;
};

/** New password + confirmation with the password rules, shared by "Reset" and "Change password". */
export function NewPasswordForm({ labels, onSave, onSaved }: NewPasswordFormProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [fieldError, setFieldError] = useState<{
    field: 'password' | 'confirm';
    text: string;
  } | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const handleSubmit = async () => {
    Keyboard.dismiss();
    const validationError = validatePasswordConfirmation(password, confirmPassword);
    setServerError(null);
    setFieldError(
      validationError
        ? {
            field: validationError === 'passwordMismatch' ? 'confirm' : 'password',
            text: t(`auth.validation.${validationError}`, authLimits),
          }
        : null,
    );
    if (validationError) return;

    setLoading(true);
    const { error } = await onSave(password);
    setLoading(false);
    if (error) {
      setServerError(t(authErrorKey(error, 'newPassword')));
      return;
    }
    setPassword('');
    setConfirmPassword('');
    onSaved();
  };

  return (
    <>
      <View>
        <PasswordInput
          purpose="new"
          label={labels.password}
          placeholder={t('auth.signin.passwordPlaceholder')}
          value={password}
          onChangeText={setPassword}
          maxLength={MAX_PASSWORD_LENGTH}
          error={fieldError?.field === 'password' ? fieldError.text : null}
        />
        {fieldError?.field !== 'password' ? (
          <ThemedText variant="bodySmall" style={styles.hint}>
            {t('auth.passwordRules', authLimits)}
          </ThemedText>
        ) : null}
      </View>
      <View>
        <PasswordInput
          purpose="new"
          label={labels.confirm}
          placeholder={t('auth.signin.passwordPlaceholder')}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          maxLength={MAX_PASSWORD_LENGTH}
          onSubmitEditing={() => void handleSubmit()}
          error={fieldError?.field === 'confirm' ? fieldError.text : null}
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
        title={loading ? t('common.loading') : labels.submit}
        onPress={() => void handleSubmit()}
        disabled={loading}
        fullWidth
      />
    </>
  );
}

const styles = StyleSheet.create({
  hint: { marginTop: spacing.one },
  message: { borderWidth: 1, borderRadius: radius.md, padding: spacing.three },
});
