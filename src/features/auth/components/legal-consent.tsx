import { router } from 'expo-router';
import { Trans } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { spacing, useTheme } from '@/theme/tokens';

/** "By continuing you agree to the Terms of use and the Privacy policy", with links. */
export function LegalConsent() {
  const { colors } = useTheme();
  const link = (path: '/terms' | '/privacy') => (
    <ThemedText
      variant="bodySmall"
      accessibilityRole="link"
      onPress={() => router.push(path)}
      style={[styles.link, { color: colors.primary }]}
    />
  );

  return (
    <ThemedText variant="bodySmall" style={styles.notice}>
      <Trans
        i18nKey="legal.consent"
        components={{ terms: link('/terms'), privacy: link('/privacy') }}
      />
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  notice: { textAlign: 'center', marginTop: spacing.two },
  link: { textDecorationLine: 'underline' },
});
