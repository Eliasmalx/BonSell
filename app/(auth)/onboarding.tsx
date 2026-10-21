import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, View } from 'react-native';

import { FormError } from '@/components/form-error';
import { FormScrollView } from '@/components/form-scroll-view';
import { ProfileFormFields } from '@/components/profile-form-fields';
import { Screen } from '@/components/screen';
import { ThemedButton } from '@/components/themed-button';
import { ThemedText } from '@/components/themed-text';
import { markOnboarded } from '@/features/profile/api';
import { useProfileForm } from '@/features/profile/hooks/use-profile-form';
import { useAuth } from '@/lib/auth-provider';
import { reportError } from '@/lib/monitoring';
import { formatPhoneForInput } from '@/lib/phone';
import { emptyProfileForm, saveProfile } from '@/lib/profile-form';
import { takePendingReturnTo } from '@/lib/return-to';
import { useSupabase } from '@/lib/supabase';
import { spacing } from '@/theme/tokens';

export default function OnboardingScreen() {
  const { t } = useTranslation();
  const { user, completeOnboarding } = useAuth();
  const supabase = useSupabase();
  // Phone accounts already verified their number: offer it as the contact phone
  // (still private unless they choose to show it).
  const form = useProfileForm({
    ...emptyProfileForm,
    phone: user?.phone ? formatPhoneForInput(`+${user.phone.replace(/^\+/, '')}`) : '',
  });
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  /** Runs a save or skip; on success leaves onboarding for where the user was going. */
  const run = async (context: string, action: () => Promise<void>) => {
    Keyboard.dismiss();
    setBusy(true);
    setFailed(false);
    try {
      await action();
      completeOnboarding();
      router.replace(takePendingReturnTo() ?? '/(tabs)');
    } catch (error) {
      reportError(context, error);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    if (!supabase || !user) return;
    const valid = form.validate();
    if (!valid) return;
    void run('Onboarding save', () =>
      saveProfile(supabase, user.id, form.values, valid.phoneE164, {
        onboarded_at: new Date().toISOString(),
      }),
    );
  };

  // Marked as done anyway, so the user is not sent back here.
  const skip = () => {
    if (supabase && user) void run('Onboarding skip', () => markOnboarded(supabase, user.id));
  };

  return (
    <Screen title={t('auth.onboarding.title')}>
      <FormScrollView contentContainerStyle={styles.container}>
        <ThemedText variant="bodySmall">{t('auth.onboarding.subtitle')}</ThemedText>
        <ProfileFormFields values={form.values} onChange={form.setField} errors={form.errors} />
        <FormError message={failed ? t('auth.onboarding.error') : null} />
        <View style={styles.actions}>
          <ThemedButton
            title={busy ? t('common.loading') : t('auth.onboarding.save')}
            onPress={save}
            disabled={busy}
            fullWidth
          />
          <ThemedButton
            title={t('auth.onboarding.skip')}
            onPress={skip}
            disabled={busy}
            variant="outline"
            fullWidth
          />
        </View>
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.three, paddingTop: spacing.two },
  actions: { gap: spacing.two, marginTop: spacing.two },
});
