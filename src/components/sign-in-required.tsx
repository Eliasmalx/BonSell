import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { router } from 'expo-router';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedButton } from '@/components/themed-button';
import { Spacing } from '@/constants/theme';

export type SignInRequiredProps = {
  /** Screen title, usually the section the visitor tried to open. */
  title?: string;
  /** Short explanation of why an account is needed. */
  description: string;
};

/** Full-screen prompt shown to signed-out visitors on gated sections. */
export function SignInRequired({ title, description }: SignInRequiredProps) {
  const { t } = useTranslation();

  return (
    <Screen title={title}>
      <ThemedView style={styles.container}>
        <ThemedText variant="muted" style={styles.body}>
          {description}
        </ThemedText>
        <ThemedButton
          title={t('auth.signInAction')}
          onPress={() => router.push('/(auth)/signin' as any)}
          fullWidth
        />
      </ThemedView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  body: {
    textAlign: 'center',
  },
});