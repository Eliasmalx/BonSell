import { useTranslation } from 'react-i18next';
import { StyleSheet, Switch } from 'react-native';
import { useEffect, useState } from 'react';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedButton } from '@/components/themed-button';
import { FormScrollView } from '@/components/form-scroll-view';
import { AreaPicker } from '@/components/area-picker';
import { Spacing, Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/lib/auth-provider';
import { getSupabase } from '@/lib/supabase';
import { router } from 'expo-router';

export default function EditProfileScreen() {
  const BIO_MAX_LENGTH = 300;
  const { t } = useTranslation();
  const { user, refreshSession } = useAuth();
  const supabase = getSupabase();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState(user?.user_metadata?.full_name || '');
  const [areaId, setAreaId] = useState<string | null>(
    user?.user_metadata?.area_id?.toString() || null,
  );
  const [bio, setBio] = useState(user?.user_metadata?.bio || '');
  const [phone, setPhone] = useState('');
  const [phoneRevealed, setPhoneRevealed] = useState(false);
  const bioTooLong = bio.length > BIO_MAX_LENGTH;

  useEffect(() => {
    if (!user?.id) return;

    let active = true;
    const loadProfile = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('display_name, area_id, bio')
        .eq('id', user.id)
        .maybeSingle();

      if (!active || !data) return;
      setDisplayName(data.display_name || '');
      setAreaId(data.area_id?.toString() || null);
      setBio(data.bio || '');
    };

    void loadProfile();
    return () => {
      active = false;
    };
  }, [supabase, user?.id]);

  const handleSave = async () => {
    if (!displayName.trim() || bioTooLong) return;
    setLoading(true);
    setError(null);

    try {
      const updates: Record<string, unknown> = {
        display_name: displayName.trim(),
        bio: bio.trim() || null,
      };
      if (areaId) updates.area_id = parseInt(areaId, 10);

      const { error: profileError } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', user?.id);

      if (profileError) throw profileError;

      if (phone.trim()) {
        const { error: contactError } = await supabase.from('profile_contact').upsert({
          user_id: user?.id,
          phone_e164: phone.trim(),
          phone_revealed: phoneRevealed,
        });
        if (contactError) throw contactError;
      }

      await refreshSession();
      router.back();
    } catch {
      setError(t('profile.saveError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen title={t('profile.edit')}>
      <FormScrollView contentContainerStyle={styles.scrollContent}>
        <ThemedView style={styles.container}>
        <ThemedText variant="muted" style={styles.subtitle}>
          {t('profile.editSubtitle')}
        </ThemedText>

        <ThemedTextInput
          label={t('profile.displayName')}
          placeholder={t('auth.onboarding.displayNamePlaceholder')}
          value={displayName}
          onChangeText={setDisplayName}
          autoCapitalize="words"
        />

        <ThemedText variant="label" style={styles.label}>
          {t('profile.area')}
        </ThemedText>
        <AreaPicker value={areaId} onChange={setAreaId} />

        <ThemedTextInput
          label={t('profile.bio')}
          placeholder={t('auth.onboarding.bioPlaceholder')}
          value={bio}
          onChangeText={setBio}
          maxLength={BIO_MAX_LENGTH}
          multiline
          numberOfLines={3}
          error={bioTooLong ? t('profile.bioTooLong') : null}
        />
        <ThemedText variant="muted" style={[styles.counter, bioTooLong && { color: theme.danger }]}>
          {t('profile.bioCount', { count: bio.length, max: BIO_MAX_LENGTH })}
        </ThemedText>

        <ThemedText variant="label" style={styles.sectionLabel}>
          {t('auth.onboarding.phone')}
        </ThemedText>
        <ThemedTextInput
          placeholder={t('auth.onboarding.phonePlaceholder')}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        <ThemedView style={styles.checkboxRow}>
          <Switch
            value={phoneRevealed}
            onValueChange={setPhoneRevealed}
            accessibilityRole="switch"
            accessibilityLabel={t('profile.phoneRevealed')}
            accessibilityState={{ checked: phoneRevealed }}
          />
          <ThemedText variant="muted">{t('auth.onboarding.phoneRevealed')}</ThemedText>
        </ThemedView>

        <ThemedButton
          title={loading ? t('common.loading') : t('profile.save')}
          onPress={handleSave}
          disabled={loading || !displayName.trim() || bioTooLong}
          fullWidth
        />

        <ThemedButton
          title={t('profile.cancel')}
          onPress={() => router.back()}
          variant="outline"
          fullWidth
        />

        {error && (
          <ThemedText variant="muted" style={[styles.error, { color: theme.danger }]}>
            {error}
          </ThemedText>
        )}
        </ThemedView>
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.three,
    paddingTop: Spacing.two,
  },
  scrollContent: { flexGrow: 1 },
  subtitle: {
    textAlign: 'center',
    marginBottom: Spacing.two,
  },
  label: {
    marginTop: Spacing.two,
  },
  sectionLabel: {
    marginTop: Spacing.four,
    marginBottom: Spacing.half,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  error: {
    textAlign: 'center',
  },
  counter: { alignSelf: 'flex-end' },
});
