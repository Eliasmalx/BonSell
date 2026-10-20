import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { FormScrollView } from '@/components/form-scroll-view';
import { NewPasswordForm } from '@/components/new-password-form';
import { Screen } from '@/components/screen';
import { ThemedButton } from '@/components/themed-button';
import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/lib/auth-provider';
import { spacing } from '@/theme/tokens';

/** Opened from the recovery email: the user holds a temporary session until a new password is set. */
export default function ResetPasswordScreen() {
  const { t } = useTranslation();
  const { updatePassword, endRecovery, signOut } = useAuth();

  const handleCancel = async () => {
    await signOut();
    endRecovery();
    router.replace('/(auth)/signin' as any);
  };

  return (
    <Screen title={t('auth.reset.title')}>
      <FormScrollView contentContainerStyle={styles.container}>
        <ThemedText variant="bodySmall">{t('auth.reset.subtitle')}</ThemedText>
        <NewPasswordForm
          labels={{
            password: t('auth.reset.newPassword'),
            confirm: t('auth.reset.confirmPassword'),
            submit: t('auth.reset.submit'),
          }}
          onSave={updatePassword}
          // The AuthGate redirects into the app once recovery mode ends.
          onSaved={endRecovery}
        />
        <ThemedButton
          title={t('auth.reset.cancel')}
          onPress={() => void handleCancel()}
          variant="outline"
          fullWidth
        />
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.three, paddingTop: spacing.two },
});
