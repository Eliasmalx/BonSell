import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, View } from 'react-native';

import { FormError } from '@/components/form-error';
import { FormScrollView } from '@/components/form-scroll-view';
import { ProfileFormFields } from '@/components/profile-form-fields';
import { ThemedButton } from '@/components/themed-button';
import { ThemedText } from '@/components/themed-text';
import { useProfileForm } from '@/features/profile/hooks/use-profile-form';
import { useAuth } from '@/lib/auth-provider';
import { reportError } from '@/lib/monitoring';
import { goBackOr } from '@/lib/navigation';
import { saveProfile, type ProfileFormValues } from '@/lib/profile-form';
import { useSupabase } from '@/lib/supabase';
import { spacing } from '@/theme/tokens';

/** "Edit profile", started from the stored values. */
export function EditProfileForm({ initial }: { initial: ProfileFormValues }) {
  const { t } = useTranslation();
  const supabase = useSupabase();
  const queryClient = useQueryClient();
  const { user, refreshSession } = useAuth();
  const form = useProfileForm(initial);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const save = async () => {
    if (!supabase || !user) return;
    const valid = form.validate();
    if (!valid) return;
    Keyboard.dismiss();
    setSaving(true);
    setSaveFailed(false);
    try {
      await saveProfile(supabase, user.id, form.values, valid.phoneE164);
      await refreshSession();
      void queryClient.invalidateQueries({ queryKey: ['own-profile'] });
      void queryClient.invalidateQueries({ queryKey: ['profile-form'] });
      goBackOr('/(tabs)/profile');
    } catch (error) {
      reportError('Save profile', error);
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormScrollView contentContainerStyle={styles.container}>
      <ThemedText variant="bodySmall">{t('profile.editSubtitle')}</ThemedText>
      <ProfileFormFields values={form.values} onChange={form.setField} errors={form.errors} />
      <FormError message={saveFailed ? t('profile.saveError') : null} />
      <View style={styles.actions}>
        <ThemedButton
          title={saving ? t('common.loading') : t('profile.save')}
          onPress={() => void save()}
          disabled={saving}
          fullWidth
        />
        <ThemedButton
          title={t('profile.cancel')}
          onPress={() => goBackOr('/(tabs)/profile')}
          variant="outline"
          fullWidth
        />
      </View>
    </FormScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.three, paddingTop: spacing.two },
  actions: { gap: spacing.two, marginTop: spacing.two },
});
