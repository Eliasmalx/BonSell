import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { LoadingState } from '@/components/states';
import { ErrorState } from '@/components/states';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth-provider';
import { getSupabase } from '@/lib/supabase';
import { router } from 'expo-router';

export default function CallbackScreen() {
  const { t } = useTranslation();
  const { refreshSession } = useAuth();
  const supabase = getSupabase();
  const { code } = useLocalSearchParams();

  useEffect(() => {
    const handleCallback = async () => {
      if (!code) {
        router.replace('/auth/signin?error=callback_failed' as any);
        return;
      }
      const { error } = await supabase.auth.exchangeCodeForSession(code as string);
      if (!error) {
        // @ts-ignore
        setTimeout(() => {
          refreshSession();
        }, 0);
        router.replace('/(tabs)' as any);
      } else {
        router.replace('/auth/signin?error=callback_failed' as any);
      }
    };
    handleCallback();
  }, [code]);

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