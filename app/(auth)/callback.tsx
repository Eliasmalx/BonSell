import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { Screen } from '@/components/screen';
import { ThemedView } from '@/components/themed-view';
import { ErrorState, LoadingState } from '@/components/states';
import { Spacing } from '@/constants/theme';
import { getSupabase } from '@/lib/supabase';

export default function CallbackScreen() {
  const { t } = useTranslation();
  const supabase = getSupabase();
  const { code, error: errorParam } = useLocalSearchParams<{ code?: string; error?: string }>();
  const hasCode = Boolean(code) && !errorParam;
  const [exchangeFailed, setExchangeFailed] = useState(false);

  useEffect(() => {
    if (!hasCode) return;

    let active = true;
    supabase.auth.exchangeCodeForSession(code as string).then(({ error }) => {
      if (!active) return;
      // On success the AuthGate redirects to onboarding or the app.
      if (error) setExchangeFailed(true);
    });

    return () => {
      active = false;
    };
  }, [code, hasCode, supabase]);

  const failed = !hasCode || exchangeFailed;

  if (failed) {
    return (
      <Screen>
        <ThemedView style={styles.container}>
          <ErrorState
            title={t('auth.callback.error')}
            actionLabel={t('common.retry')}
            onAction={() => router.replace('/(auth)/signin')}
          />
        </ThemedView>
      </Screen>
    );
  }

  return (
    <Screen>
      <ThemedView style={styles.container}>
        <LoadingState message={t('auth.callback.title')} />
      </ThemedView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
});
