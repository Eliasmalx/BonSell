import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, Switch } from 'react-native';
import { useState } from 'react';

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

export default function OnboardingScreen() {
  const BIO_MAX_LENGTH = 300;
  const { t } = useTranslation();
  const { user, completeOnboarding } = useAuth();
  const supabase = getSupabase();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState('');
  const [areaId, setAreaId] = useState<string | null>(null);
  const [bio, setBio] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneRevealed, setPhoneRevealed] = useState(false);
  const bioTooLong = bio.length > BIO_MAX_LENGTH;

  const markOnboarded = async (updates: Record<string, unknown>) => {
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ ...updates, onboarded_at: new Date().toISOString() })
      .eq('id', user?.id);
    if (profileError) throw profileError;
  };

  const handleSave = async () => {
    if (!displayName.trim() || bioTooLong) return;
    Keyboard.dismiss();
    setLoading(true);
    setError(null);

    try {
      const updates: Record<string, unknown> = {
        display_name: displayName.trim(),
        bio: bio.trim() || null,
      };
      if (areaId) updates.area_id = parseInt(areaId, 10);

      await markOnboarded(updates);

      // Save phone if provided.
      if (phone.trim()) {
        const { error: contactError } = await supabase.from('profile_contact').upsert({
          user_id: user?.id,
          phone_e164: phone.trim(),
          phone_revealed: phoneRevealed,
        });
        if (contactError) throw contactError;
      }

      completeOnboarding();
      router.replace('/(tabs)');
    } catch {
      setError(t('auth.onboarding.error'));
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = async () => {
    Keyboard.dismiss();
    setLoading(true);
    setError(null);

    try {
      // Mark onboarding as done so we do not redirect here again.
      await markOnboarded({});
      completeOnboarding();
      router.replace('/(tabs)');
    } catch {
      setError(t('auth.onboarding.error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen title={t('auth.onboarding.title')}>
      <FormScrollView contentContainerStyle={styles.scrollContent}>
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

        <AreaPicker label={t('auth.onboarding.area')} value={areaId} onChange={setAreaId} />

        <ThemedTextInput
          label={t('auth.onboarding.bio')}
          placeholder={t('auth.onboarding.bioPlaceholder')}
          value={bio}
          onChangeText={setBio}
          maxLength={BIO_MAX_LENGTH}
          multiline
          numberOfLines={3}
          error={bioTooLong ? t('auth.onboarding.bioTooLong') : null}
        />
        <ThemedText variant="muted" style={[styles.counter, bioTooLong && { color: theme.danger }]}>
          {t('auth.onboarding.bioCount', { count: bio.length, max: BIO_MAX_LENGTH })}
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
        <ThemedView style={styles.switchRow}>
          <Switch value={phoneRevealed} onValueChange={setPhoneRevealed} />
          <ThemedText variant="muted" style={styles.switchLabel}>
            {t('auth.onboarding.phoneRevealed')}
          </ThemedText>
        </ThemedView>

        <ThemedButton
          title={loading ? t('common.loading') : t('auth.onboarding.save')}
          onPress={handleSave}
          disabled={loading || !displayName.trim() || bioTooLong}
          fullWidth
        />

        <ThemedButton
          title={t('auth.onboarding.skip')}
          onPress={handleSkip}
          disabled={loading}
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
  sectionLabel: {
    marginTop: Spacing.four,
    marginBottom: Spacing.half,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  switchLabel: {
    flex: 1,
  },
  error: {
    textAlign: 'center',
  },
  counter: { alignSelf: 'flex-end' },
});
