import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ResendConfirmation } from '@/components/resend-confirmation';
import { ThemedButton } from '@/components/themed-button';
import { ThemedText } from '@/components/themed-text';
import { spacing, useTheme } from '@/theme/tokens';

/** After creating an account: open the link we emailed (or resend it). */
export function ConfirmEmailNotice({ email, onBack }: { email: string; onBack: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>
        <Ionicons name="mail-unread-outline" size={36} color={colors.primary} />
      </View>
      <ThemedText variant="body">{t('auth.confirm.body', { email })}</ThemedText>
      <ThemedText variant="bodySmall">{t('auth.confirm.spamHint')}</ThemedText>
      <ResendConfirmation email={email} />
      <ThemedButton
        title={t('auth.confirm.backToSignIn')}
        onPress={onBack}
        variant="outline"
        fullWidth
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.three, paddingTop: spacing.two },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginVertical: spacing.two,
  },
});
