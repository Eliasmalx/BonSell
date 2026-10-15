import { useTranslation } from 'react-i18next';
import { StyleSheet, Alert, Platform, Switch } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedButton } from '@/components/themed-button';
import { Colors, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/lib/auth-provider';
import { getSupabase } from '@/lib/supabase';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { signOut } = useAuth();
  const supabase = getSupabase();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;
  const [loading, setLoading] = useState(false);
  const [phoneRevealed, setPhoneRevealed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const loadContactPreference = async () => {
      setLoading(true);
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;

        const { data, error: contactError } = await supabase
          .from('profile_contact')
          .select('phone_revealed')
          .eq('user_id', user.id)
          .maybeSingle();

        if (contactError) throw contactError;
        if (mounted) setPhoneRevealed(Boolean(data?.phone_revealed));
      } catch {
        if (mounted) setError(t('profile.phoneRevealedError'));
      } finally {
        if (mounted) setLoading(false);
      }
    };

    void loadContactPreference();
    return () => {
      mounted = false;
    };
  }, [supabase, t]);

  const handleTogglePhoneRevealed = async (newValue: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { error } = await supabase.from('profile_contact').upsert({
        user_id: user.id,
        phone_revealed: newValue,
      });
      if (error) throw error;
      setPhoneRevealed(newValue);
    } catch {
      setError(t('profile.phoneRevealedError'));
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = () => {
    const completeSignOut = async () => {
      await signOut();
      router.replace('/(auth)/signin' as any);
    };

    if (Platform.OS === 'web') {
      if (globalThis.confirm(t('auth.signout.confirm'))) void completeSignOut();
      return;
    }

    Alert.alert(t('auth.signout.confirm'), '', [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('profile.logout'),
        style: 'destructive',
        onPress: () => void completeSignOut(),
      },
    ]);
  };

  return (
    <Screen title={t('profile.settings')}>
      <ThemedView style={styles.container}>
        <ThemedText variant="subtitle" style={styles.sectionTitle}>
          {t('profile.privacy')}
        </ThemedText>

        <ThemedView style={styles.settingRow}>
          <ThemedView style={styles.settingInfo}>
            <ThemedText variant="label">{t('profile.phoneRevealed')}</ThemedText>
            <ThemedText variant="muted">{t('profile.phoneRevealedDesc')}</ThemedText>
          </ThemedView>
          <Switch
            value={phoneRevealed}
            onValueChange={handleTogglePhoneRevealed}
            disabled={loading}
            accessibilityRole="switch"
            accessibilityLabel={t('profile.phoneRevealed')}
            accessibilityState={{ checked: phoneRevealed }}
          />
        </ThemedView>

        <ThemedView style={styles.divider} />

        <ThemedText variant="subtitle" style={styles.sectionTitle}>
          {t('profile.account')}
        </ThemedText>

        <ThemedButton
          title={t('profile.edit')}
          onPress={() => router.push('/profile/edit' as any)}
          variant="outline"
          fullWidth
        />

        <ThemedButton
          title={t('profile.changePassword')}
          onPress={() => router.push('/profile/change-password' as any)}
          variant="outline"
          fullWidth
        />

        <ThemedView style={styles.divider} />

        {error ? (
          <ThemedText variant="muted" style={{ color: theme.danger }}>
            {error}
          </ThemedText>
        ) : null}

        <ThemedButton
          title={t('profile.logout')}
          onPress={handleSignOut}
          variant="secondary"
          fullWidth
        />
      </ThemedView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.three,
    paddingTop: Spacing.two,
  },
  sectionTitle: {
    marginTop: Spacing.four,
    marginBottom: Spacing.two,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.three,
  },
  settingInfo: {
    flex: 1,
    gap: 4,
  },
  divider: {
    height: 1,
    marginVertical: Spacing.two,
  },
});
