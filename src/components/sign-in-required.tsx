import { router, usePathname } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedButton } from '@/components/themed-button';
import { ThemedText } from '@/components/themed-text';
import { signInHref } from '@/lib/return-to';
import { spacing } from '@/theme/tokens';

export type SignInRequiredProps = {
  /** Screen title, usually the section the visitor tried to open. */
  title?: string;
  /** Short explanation of why an account is needed. */
  description: string;
};

/** Full-screen prompt shown to signed-out visitors on gated sections; returns here after signing in. */
export function SignInRequired({ title, description }: SignInRequiredProps) {
  const { t } = useTranslation();
  const pathname = usePathname();

  return (
    <Screen title={title}>
      <View style={styles.container}>
        <ThemedText variant="bodySmall" style={styles.body}>
          {description}
        </ThemedText>
        <ThemedButton
          title={t('auth.signInAction')}
          onPress={() => router.push(signInHref(pathname) as any)}
          fullWidth
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.three,
  },
  body: {
    textAlign: 'center',
  },
});
