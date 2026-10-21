import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, View } from 'react-native';

import { FormScrollView } from '@/components/form-scroll-view';
import { ProfileFormFields } from '@/components/profile-form-fields';
import { Screen } from '@/components/screen';
import { ThemedButton } from '@/components/themed-button';
import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/lib/auth-provider';
import {
  emptyProfileForm,
  saveProfile,
  validateProfileForm,
  type ProfileFormErrors,
  type ProfileFormValues,
} from '@/lib/profile-form';
import { formatPhoneForInput } from '@/lib/phone';
import { takePendingReturnTo } from '@/lib/return-to';
import { useSupabase } from '@/lib/supabase';
import { radius, spacing, useTheme } from '@/theme/tokens';
import { reportError } from '@/lib/monitoring';

export default function OnboardingScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { user, completeOnboarding } = useAuth();
  const supabase = useSupabase();
  // Phone accounts already verified their number: offer it as the contact phone
  // (still private unless they choose to show it).
  const [values, setValues] = useState<ProfileFormValues>(() => ({
    ...emptyProfileForm,
    phone: user?.phone ? formatPhoneForInput(`+${user.phone.replace(/^\+/, '')}`) : '',
  }));
  const [errors, setErrors] = useState<ProfileFormErrors>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setField = useCallback(
    <K extends keyof ProfileFormValues>(field: K, value: ProfileFormValues[K]) => {
      setValues((prev) => ({ ...prev, [field]: value }));
      setErrors((prev) => {
        if (!(field in prev)) return prev;
        const next = { ...prev };
        delete next[field as keyof ProfileFormErrors];
        return next;
      });
    },
    [],
  );

  const finish = () => {
    completeOnboarding();
    // Back to where the visitor was asked to sign in, or the home feed.
    router.replace((takePendingReturnTo() ?? '/(tabs)') as any);
  };

  const handleSave = async () => {
    if (!supabase || !user?.id) return;
    const validated = validateProfileForm(values);
    if (!validated.ok) {
      setErrors(validated.errors);
      return;
    }
    Keyboard.dismiss();
    setLoading(true);
    setError(null);
    try {
      await saveProfile(supabase, user.id, values, validated.phoneE164, {
        onboarded_at: new Date().toISOString(),
      });
      finish();
    } catch (err) {
      reportError('Onboarding save', err);
      setError(t('auth.onboarding.error'));
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = async () => {
    if (!supabase || !user?.id) return;
    Keyboard.dismiss();
    setLoading(true);
    setError(null);
    try {
      // Mark onboarding as done so we do not redirect here again.
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ onboarded_at: new Date().toISOString() })
        .eq('id', user.id);
      if (profileError) throw profileError;
      finish();
    } catch (err) {
      reportError('Onboarding skip', err);
      setError(t('auth.onboarding.error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen title={t('auth.onboarding.title')}>
      <FormScrollView contentContainerStyle={styles.container}>
        <ThemedText variant="bodySmall">{t('auth.onboarding.subtitle')}</ThemedText>
        <ProfileFormFields values={values} onChange={setField} errors={errors} />
        {error ? (
          <View
            style={[styles.message, { borderColor: colors.error }]}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            <ThemedText style={{ color: colors.error }}>{error}</ThemedText>
          </View>
        ) : null}
        <View style={styles.actions}>
          <ThemedButton
            title={loading ? t('common.loading') : t('auth.onboarding.save')}
            onPress={() => void handleSave()}
            disabled={loading}
            fullWidth
          />
          <ThemedButton
            title={t('auth.onboarding.skip')}
            onPress={() => void handleSkip()}
            disabled={loading}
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
  message: { borderWidth: 1, borderRadius: radius.md, padding: spacing.three },
  actions: { gap: spacing.two, marginTop: spacing.two },
});
