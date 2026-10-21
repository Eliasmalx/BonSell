import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Linking, Platform, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { RatingSummary } from '@/components/rating-summary';
import { Screen } from '@/components/screen';
import {
  useProfileFacts,
  PUBLIC_PROFILE_FIELDS,
  type PublicProfile,
} from '@/components/seller-summary';
import { SettingsRow, SettingsSection } from '@/components/settings-row';
import { ErrorState, LoadingState } from '@/components/states';
import { ThemedButton } from '@/components/themed-button';
import { ThemedSelect } from '@/components/themed-select';
import { ThemedText } from '@/components/themed-text';
import { UserAvatar } from '@/components/user-avatar';
import { LEGAL_CONTACT_EMAIL } from '@/constants/legal';
import type { ThemeMode } from '@/contexts/theme-context';
import {
  isSupportedLanguage,
  setLanguage as persistLanguage,
  type SupportedLanguage,
} from '@/i18n';
import { useAuth } from '@/lib/auth-provider';
import { formatPhoneForInput } from '@/lib/phone';
import { getSupabase } from '@/lib/supabase';
import { spacing, useTheme } from '@/theme/tokens';

const THEME_KEY = 'bonsell_theme';

type LoadState = 'loading' | 'ready' | 'error';

/** Own profile hub: public summary, activity, privacy, preferences and account. */
export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const { user, signOut } = useAuth();
  const supabase = getSupabase();
  const { colors, mode, setMode } = useTheme();

  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [activeCount, setActiveCount] = useState<number | null>(null);
  const [phoneRevealed, setPhoneRevealed] = useState(false);
  const [hasPhone, setHasPhone] = useState(false);
  const [savingPhone, setSavingPhone] = useState(false);
  const [phoneError, setPhoneError] = useState(false);
  const [loadState, setLoadState] = useState<LoadState>('loading');

  const resolvedLanguage = i18n.resolvedLanguage ?? '';
  const language: SupportedLanguage = isSupportedLanguage(resolvedLanguage)
    ? resolvedLanguage
    : 'en';

  const loadProfile = useCallback(
    async (isActive: () => boolean = () => true) => {
      if (!user?.id) return;
      try {
        const [profileRes, listingsRes, contactRes] = await Promise.all([
          supabase.from('profiles').select(PUBLIC_PROFILE_FIELDS).eq('id', user.id).maybeSingle(),
          supabase
            .from('listings')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .eq('status', 'active'),
          supabase
            .from('profile_contact')
            .select('phone_revealed, phone_e164')
            .eq('user_id', user.id)
            .maybeSingle(),
        ]);
        if (profileRes.error) throw profileRes.error;
        if (!isActive()) return;
        setProfile(profileRes.data as PublicProfile | null);
        setActiveCount(listingsRes.error ? null : (listingsRes.count ?? 0));
        setPhoneRevealed(Boolean(contactRes.data?.phone_revealed));
        setHasPhone(Boolean(contactRes.data?.phone_e164));
        setLoadState('ready');
      } catch {
        // Keep showing what we have on a refocus; only block the first load.
        if (isActive()) setLoadState((prev) => (prev === 'ready' ? prev : 'error'));
      }
    },
    [supabase, user],
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void loadProfile(() => active);
      return () => {
        active = false;
      };
    }, [loadProfile]),
  );

  const { name, facts, average, count } = useProfileFacts(profile);
  const displayName = profile?.display_name || user?.email || t('common.unknown');

  const handleTogglePhone = async (value: boolean) => {
    if (!user?.id) return;
    setSavingPhone(true);
    setPhoneError(false);
    const previous = phoneRevealed;
    setPhoneRevealed(value);
    const { error } = await supabase
      .from('profile_contact')
      .upsert({ user_id: user.id, phone_revealed: value });
    if (error) {
      setPhoneRevealed(previous);
      setPhoneError(true);
    }
    setSavingPhone(false);
  };

  const handleLanguageChange = (value: string) => {
    if (isSupportedLanguage(value)) void persistLanguage(value);
  };

  const handleThemeChange = (value: string) => {
    const next = value as ThemeMode;
    setMode(next);
    AsyncStorage.setItem(THEME_KEY, next).catch(() => {
      // The choice still applies for this session.
    });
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
      { text: t('profile.logout'), style: 'destructive', onPress: () => void completeSignOut() },
    ]);
  };

  if (loadState === 'loading') {
    return (
      <Screen title={t('profile.title')}>
        <LoadingState />
      </Screen>
    );
  }

  if (loadState === 'error') {
    return (
      <Screen title={t('profile.title')}>
        <ErrorState
          title={t('common.error')}
          actionLabel={t('common.retry')}
          onAction={() => {
            setLoadState('loading');
            void loadProfile();
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen title={t('profile.title')}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Header: what other users see */}
        <View style={styles.header}>
          <View style={styles.identity}>
            <UserAvatar name={displayName} url={profile?.avatar_url} size={72} />
            <View style={styles.identityText}>
              <ThemedText variant="h2" numberOfLines={2}>
                {profile?.display_name ? name : displayName}
              </ThemedText>
              {facts ? <ThemedText variant="bodySmall">{facts}</ThemedText> : null}
              <RatingSummary average={average} count={count} />
            </View>
          </View>
          <View style={styles.headerActions}>
            <View style={styles.headerAction}>
              <ThemedButton
                title={t('profile.edit')}
                onPress={() => router.push('/profile/edit' as any)}
                variant="outline"
                fullWidth
              />
            </View>
            <View style={styles.headerAction}>
              <ThemedButton
                title={t('profile.viewPublic')}
                onPress={() => user && router.push(`/user/${user.id}` as any)}
                variant="outline"
                fullWidth
              />
            </View>
          </View>
        </View>

        <SettingsSection title={t('profile.activity')}>
          <SettingsRow
            icon="pricetags-outline"
            label={t('profile.myListings')}
            value={
              activeCount === null ? undefined : t('profile.activeListings', { count: activeCount })
            }
            onPress={() => router.push('/(tabs)/my-listings' as any)}
            divider={false}
          />
          <SettingsRow
            icon="heart-outline"
            label={t('profile.favorites')}
            onPress={() => router.push('/(tabs)/favorites' as any)}
          />
        </SettingsSection>

        <SettingsSection title={t('profile.privacy')}>
          <SettingsRow
            icon="logo-whatsapp"
            label={t('profile.phoneRevealed')}
            description={
              phoneError
                ? t('profile.phoneRevealedError')
                : hasPhone
                  ? t('profile.phoneRevealedDesc')
                  : t('profile.phoneRevealedNeedsPhone')
            }
            // Without a number there is nothing to show: send them to add one.
            onPress={hasPhone ? undefined : () => router.push('/profile/edit' as any)}
            divider={false}
            trailing={
              <Switch
                value={hasPhone && phoneRevealed}
                onValueChange={(value) => void handleTogglePhone(value)}
                disabled={savingPhone || !hasPhone}
                trackColor={{ true: colors.primary, false: colors.border }}
                accessibilityLabel={t('profile.phoneRevealed')}
              />
            }
          />
        </SettingsSection>

        <SettingsSection title={t('profile.preferences')}>
          <SettingsRow icon="language-outline" label={t('settings.language')} divider={false}>
            <ThemedSelect
              value={language}
              onChange={handleLanguageChange}
              accessibilityLabel={t('settings.language')}
              options={[
                { value: 'en', label: t('settings.english') },
                { value: 'nl', label: t('settings.dutch') },
                { value: 'es', label: t('settings.spanish') },
              ]}
            />
          </SettingsRow>
          <SettingsRow icon="contrast-outline" label={t('settings.theme')}>
            <ThemedSelect
              value={mode}
              onChange={handleThemeChange}
              accessibilityLabel={t('settings.theme')}
              options={[
                { value: 'system', label: t('settings.system') },
                { value: 'light', label: t('settings.light') },
                { value: 'dark', label: t('settings.dark') },
              ]}
            />
          </SettingsRow>
        </SettingsSection>

        <SettingsSection title={t('legal.section')}>
          <SettingsRow
            icon="shield-outline"
            label={t('legal.privacy.title')}
            onPress={() => router.push('/privacy')}
            divider={false}
          />
          <SettingsRow
            icon="document-text-outline"
            label={t('legal.terms.title')}
            onPress={() => router.push('/terms')}
          />
          <SettingsRow
            icon="mail-outline"
            label={t('legal.contact')}
            description={t('legal.contactDescription')}
            value={LEGAL_CONTACT_EMAIL}
            onPress={() => void Linking.openURL(`mailto:${LEGAL_CONTACT_EMAIL}`)}
          />
        </SettingsSection>

        <SettingsSection title={t('profile.account')}>
          {/* Accounts sign in with either an email + password or a phone + SMS code. */}
          {user?.email ? (
            <SettingsRow
              icon="mail-outline"
              label={t('profile.email')}
              description={t('profile.emailPrivate')}
              value={user.email}
              divider={false}
            />
          ) : (
            <SettingsRow
              icon="phone-portrait-outline"
              label={t('profile.signInPhone')}
              description={t('profile.emailPrivate')}
              value={user?.phone ? formatPhoneForInput(`+${user.phone.replace(/^\+/, '')}`) : ''}
              divider={false}
            />
          )}
          {user?.email ? (
            <SettingsRow
              icon="key-outline"
              label={t('profile.changePassword')}
              onPress={() => router.push('/profile/change-password' as any)}
            />
          ) : null}
          <SettingsRow
            icon="log-out-outline"
            label={t('profile.logout')}
            onPress={handleSignOut}
            destructive
          />
        </SettingsSection>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.four,
    paddingTop: spacing.two,
    paddingBottom: spacing.five,
  },
  header: { gap: spacing.three },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.three },
  identityText: { flex: 1, minWidth: 0, gap: spacing.half },
  headerActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.two },
  headerAction: { flexGrow: 1, flexBasis: 140 },
});
