import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedButton } from '@/components/themed-button';
import { ThemedText } from '@/components/themed-text';
import { useCountdown } from '@/hooks/use-countdown';
import { authErrorKey } from '@/lib/auth-errors';
import { useAuth } from '@/lib/auth-provider';
import { spacing, useTheme } from '@/theme/tokens';

/** "Resend confirmation email" with a countdown, for sign-ups waiting on their link. */
export function ResendConfirmation({ email }: { email: string }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { resendConfirmation } = useAuth();
  const { secondsLeft, start } = useCountdown();
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const resend = async () => {
    setSending(true);
    setStatus(null);
    const { error } = await resendConfirmation(email);
    setSending(false);
    if (error) {
      setStatus({ ok: false, text: t(authErrorKey(error, 'resend')) });
      return;
    }
    setStatus({ ok: true, text: t('auth.confirm.resent') });
    start();
  };

  return (
    <View style={styles.container}>
      <ThemedButton
        title={
          secondsLeft > 0
            ? t('auth.confirm.resendIn', { seconds: secondsLeft })
            : sending
              ? t('common.loading')
              : t('auth.confirm.resend')
        }
        onPress={() => void resend()}
        disabled={sending || secondsLeft > 0 || !email}
        variant="outline"
        fullWidth
      />
      {status ? (
        <ThemedText
          variant="bodySmall"
          accessibilityLiveRegion="polite"
          style={{ color: status.ok ? colors.text : colors.error }}
        >
          {status.text}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.two },
});
