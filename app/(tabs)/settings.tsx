import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { Alert } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedButton } from '@/components/themed-button';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth-provider';
import { getSupabase } from '@/lib/supabase';
import { router } from 'expo-router';
import { useState } from 'react';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { signOut } = useAuth();
  const supabase = getSupabase();
  const [loading, setLoading] = useState(false);
  const [phoneRevealed, setPhoneRevealed] = useState(false);

  const handleTogglePhoneRevealed = async (newValue: boolean) => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { error } = await supabase
        .from('profile_contact')
        .upsert({
          user_id: user.id,
          phone_revealed: newValue,
        });
      if (error) throw error;
      setPhoneRevealed(newValue);
    } catch {
      // Error handled silently for now
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      t('auth.signout.confirm'),
      '',
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('auth.signout.confirm'), style: 'destructive', onPress: async () => {
          await signOut();
          router.replace('/(auth)/signin' as any);
        }},
      ]
    );
  };

  return (
    <Screen title={t('profile.settings')}>
      <ThemedView style={styles.container}>
        <ThemedText variant="subtitle" style={styles.sectionTitle}>
          {t('profile.phoneRevealed') || 'Privacidad'}
        </ThemedText>

        <ThemedView style={styles.settingRow}>
          <ThemedView style={styles.settingInfo}>
            <ThemedText variant="label">
              {t('profile.phoneRevealed') || 'Mostrar WhatsApp'}
            </ThemedText>
            <ThemedText variant="muted">
              {t('profile.phoneRevealedDesc') || 'Permitir que compradores vean tu WhatsApp en tus anuncios'}
            </ThemedText>
          </ThemedView>
          <input
            type="checkbox"
            checked={phoneRevealed}
            onChange={(e) => {
              setPhoneRevealed(e.target.checked);
              // toggle would call handleTogglePhoneRevealed
            }}
            disabled={loading}
            style={styles.checkbox}
          />
        </ThemedView>

        <ThemedView style={styles.divider} />

        <ThemedText variant="subtitle" style={styles.sectionTitle}>
          {t('profile.settings') || 'Cuenta'}
        </ThemedText>

        <ThemedButton
          title={t('profile.edit') || 'Editar perfil'}
          onPress={() => router.push('/profile/edit' as any)}
          variant="outline"
          fullWidth
        />

        <ThemedButton
          title={t('profile.changePassword') || 'Cambiar contraseña'}
          onPress={() => router.push('/profile/change-password' as any)}
          variant="outline"
          fullWidth
        />

        <ThemedView style={styles.divider} />

        <ThemedButton
          title={t('profile.logout') || 'Cerrar sesión'}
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
  checkbox: {
    width: 24,
    height: 24,
  },
  divider: {
    height: 1,
    marginVertical: Spacing.two,
  },
});