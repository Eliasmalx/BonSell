import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, View } from 'react-native';

import { FormScrollView } from '@/components/form-scroll-view';
import { ProfileFormFields } from '@/components/profile-form-fields';
import { Screen } from '@/components/screen';
import { ErrorState, LoadingState } from '@/components/states';
import { ThemedButton } from '@/components/themed-button';
import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/lib/auth-provider';
import { goBackOr } from '@/lib/navigation';
import { formatPhoneForInput } from '@/lib/phone';
import {
  emptyProfileForm,
  saveProfile,
  validateProfileForm,
  type ProfileFormErrors,
  type ProfileFormValues,
} from '@/lib/profile-form';
import { useSupabase } from '@/lib/supabase';
import { radius, spacing, useTheme } from '@/theme/tokens';
import { reportError } from '@/lib/monitoring';

export default function EditProfileScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { user, refreshSession } = useAuth();
  const supabase = useSupabase();
  const userId = user?.id;
  const [values, setValues] = useState<ProfileFormValues>(emptyProfileForm);
  const [errors, setErrors] = useState<ProfileFormErrors>({});
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [reloadKey, setReloadKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);

  // The form only shows once the stored profile and contact are loaded, so a
  // save never overwrites them with blanks.
  useEffect(() => {
    if (!supabase || !userId) return;
    let active = true;
    const load = async () => {
      const [profileRes, contactRes] = await Promise.all([
        supabase.from('profiles').select('display_name, area_id, bio').eq('id', userId).single(),
        supabase
          .from('profile_contact')
          .select('phone_e164, phone_revealed')
          .eq('user_id', userId)
          .maybeSingle(),
      ]);
      if (!active) return;
      if (profileRes.error || contactRes.error) {
        reportError('Load profile', profileRes.error ?? contactRes.error);
        setLoadState('error');
        return;
      }
      setValues({
        displayName: profileRes.data.display_name ?? '',
        areaId: profileRes.data.area_id ? String(profileRes.data.area_id) : null,
        bio: profileRes.data.bio ?? '',
        phone: formatPhoneForInput(contactRes.data?.phone_e164),
        phoneRevealed: Boolean(contactRes.data?.phone_revealed),
      });
      setLoadState('ready');
    };
    void load();
    return () => {
      active = false;
    };
  }, [supabase, userId, reloadKey]);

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

  const handleSave = async () => {
    if (!supabase || !userId) return;
    const validated = validateProfileForm(values);
    if (!validated.ok) {
      setErrors(validated.errors);
      return;
    }
    Keyboard.dismiss();
    setSaving(true);
    setSaveError(false);
    try {
      await saveProfile(supabase, userId, values, validated.phoneE164);
      await refreshSession();
      goBackOr('/(tabs)/profile');
    } catch (err) {
      reportError('Save profile', err);
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  };

  if (loadState === 'loading') {
    return (
      <Screen title={t('profile.edit')}>
        <LoadingState />
      </Screen>
    );
  }

  if (loadState === 'error') {
    return (
      <Screen title={t('profile.edit')}>
        <ErrorState
          title={t('common.error')}
          actionLabel={t('common.retry')}
          onAction={() => {
            setLoadState('loading');
            setReloadKey((key) => key + 1);
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen title={t('profile.edit')}>
      <FormScrollView contentContainerStyle={styles.container}>
        <ThemedText variant="bodySmall">{t('profile.editSubtitle')}</ThemedText>
        <ProfileFormFields values={values} onChange={setField} errors={errors} />
        {saveError ? (
          <View
            style={[styles.message, { borderColor: colors.error }]}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            <ThemedText style={{ color: colors.error }}>{t('profile.saveError')}</ThemedText>
          </View>
        ) : null}
        <View style={styles.actions}>
          <ThemedButton
            title={saving ? t('common.loading') : t('profile.save')}
            onPress={() => void handleSave()}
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.three, paddingTop: spacing.two },
  message: { borderWidth: 1, borderRadius: radius.md, padding: spacing.three },
  actions: { gap: spacing.two, marginTop: spacing.two },
});
