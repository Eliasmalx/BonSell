import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { FormScrollView } from '@/components/form-scroll-view';
import { NewPasswordForm } from '@/components/new-password-form';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/lib/auth-provider';
import { radius, spacing, useTheme } from '@/theme/tokens';

export default function ChangePasswordScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { updatePassword } = useAuth();
  const [success, setSuccess] = useState(false);

  return (
    <Screen title={t('auth.changePassword.title')}>
      <FormScrollView contentContainerStyle={styles.container}>
        <ThemedText variant="bodySmall">{t('auth.changePassword.subtitle')}</ThemedText>
        <NewPasswordForm
          labels={{
            password: t('auth.changePassword.newPassword'),
            confirm: t('auth.changePassword.confirmPassword'),
            submit: t('auth.changePassword.submit'),
          }}
          onSave={async (password) => {
            setSuccess(false);
            return updatePassword(password);
          }}
          onSaved={() => setSuccess(true)}
        />
        {success ? (
          <View
            style={[styles.success, { backgroundColor: colors.primarySoft }]}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            <ThemedText style={{ color: colors.text }}>
              {t('auth.changePassword.success')}
            </ThemedText>
          </View>
        ) : null}
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.three, paddingTop: spacing.two },
  success: { borderRadius: radius.md, padding: spacing.three },
});
