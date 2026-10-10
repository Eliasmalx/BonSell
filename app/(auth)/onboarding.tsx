import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Keyboard } from 'react-native';
import { useState } from 'react';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedButton } from '@/components/themed-button';
import { LoadingState } from '@/components/states';
import { ErrorState } from '@/components/states';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth-provider';
import { getSupabase } from '@/lib/supabase';
import { router } from 'expo-router';

const areaOptions = [
  { id: 1, slug: 'kralendijk', label: 'Kralendijk' },
  { id: 2, slug: 'rincon', label: 'Rincon' },
  { id: 3, slug: 'playa', label: 'Playa' },
  { id: 4, slug: 'hato', label: 'Hato' },
  { id: 5, slug: 'antriol', label: 'Antriol' },
  { id: 6, slug: 'nikiboko', label: 'Nikiboko' },
  { id: 7, slug: 'sorobon', label: 'Sorobon' },
  { id: 8, slug: 'belnem', label: 'Belnem' },
];

export default function OnboardingScreen() {
  const { t } = useTranslation();
  const { user, refreshSession } = useAuth();
  const supabase = getSupabase();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState('');
  const [areaId, setAreaId] = useState<string | null>(null);
  const [bio, setBio] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneRevealed, setPhoneRevealed] = useState(false);

  const handleSave = async () => {
    if (!displayName.trim()) return;
    Keyboard.dismiss();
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

      // Save phone if provided
      if (phone.trim()) {
        const { error: contactError } = await supabase
          .from('profile_contact')
          .upsert({
            user_id: user?.id,
            phone_e164: phone.trim(),
            phone_revealed: phoneRevealed,
          });
        if (contactError) throw contactError;
      }

      await refreshSession();
      router.replace('/(tabs)');
    } catch (err) {
      setError(t('auth.onboarding.error'));
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    router.replace('/(tabs)');
  };

  return (
    <Screen title={t('auth.onboarding.title')}>
      <ThemedView style={styles.container}>
        <ThemedText variant="muted" style={styles.subtitle}>
          {t('auth.onboarding.subtitle')}
        </ThemedText>

        <ThemedTextInput
          label={t('auth.onboarding.displayName')}
          placeholder={t('auth.onboarding.displayNamePlaceholder')}
          value={displayName}
          onChangeText={setDisplayName}
          autoCapitalize="words"
        />

        <ThemedText variant="label" style={styles.label}>
          {t('auth.onboarding.area')}
        </ThemedText>
        <ThemedView style={styles.selectWrapper}>
          <select
            value={areaId || ''}
            onChange={(e) => setAreaId(e.target.value)}
            style={styles.select}
          >
            <option value="">{t('auth.onboarding.areaPlaceholder')}</option>
            {areaOptions.map((a) => (
              <option key={a.id} value={String(a.id)}>
                {a.label}
              </option>
            ))}
          </select>
        </ThemedView>

        <ThemedTextInput
          label={t('auth.onboarding.bio')}
          placeholder={t('auth.onboarding.bioPlaceholder')}
          value={bio}
          onChangeText={setBio}
          multiline
          numberOfLines={3}
        />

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
          <input
            type="checkbox"
            checked={phoneRevealed}
            onChange={(e) => setPhoneRevealed(e.target.checked)}
            style={styles.checkbox}
          />
          <ThemedText variant="muted">{t('auth.onboarding.phoneRevealed')}</ThemedText>
        </ThemedView>

        <ThemedButton
          title={loading ? t('common.loading') : t('auth.onboarding.save')}
          onPress={handleSave}
          disabled={loading || !displayName.trim()}
          fullWidth
        />

        <ThemedButton
          title={t('auth.onboarding.skip')}
          onPress={handleSkip}
          variant="outline"
          fullWidth
        />

        {error && <ThemedText variant="muted" style={styles.error}>{error}</ThemedText>}
      </ThemedView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.three,
    paddingTop: Spacing.two,
  },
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
  selectWrapper: {
    borderWidth: 1,
    borderRadius: 8,
    overflow: 'hidden',
  },
  select: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#fff',
    color: '#000',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkbox: {
    width: 20,
    height: 20,
  },
  error: {
    textAlign: 'center',
    color: 'red',
  },
});