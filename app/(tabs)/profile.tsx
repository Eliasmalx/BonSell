import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert, Linking, Platform } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedButton } from '@/components/themed-button';
import { LoadingState } from '@/components/states';
import { Spacing, Radius, Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/lib/auth-provider';
import { getSupabase } from '@/lib/supabase';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { areas } from '@/constants/areas';

type ProfileData = {
  display_name: string;
  avatar_url: string | null;
  area_id: number | null;
  bio: string | null;
};

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();
  const supabase = getSupabase();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;
  const [loading, setLoading] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [profile, setProfile] = useState<ProfileData | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!user?.id) return undefined;

      let active = true;
      const loadProfile = async () => {
        const { data } = await supabase
          .from('profiles')
          .select('display_name, avatar_url, area_id, bio')
          .eq('id', user.id)
          .maybeSingle();

        if (active && data) setProfile(data as ProfileData);
      };

      void loadProfile();
      return () => {
        active = false;
      };
    }, [supabase, user]),
  );

  const displayName = profile?.display_name || user?.user_metadata?.full_name;
  const areaName = areas.find((area) => area.id === profile?.area_id)?.label;

  const handleEditProfile = () => {
    router.push('/profile/edit' as any);
  };

  const handleSettings = () => {
    router.push('/profile/settings' as any);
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

  const handleMyListings = () => {
    router.push('/profile/my-listings' as any);
  };

  return (
    <Screen title={t('profile.title')}>
      <ThemedView style={styles.container}>
        {/* Avatar section */}
        <ThemedView style={styles.avatarSection}>
          <ThemedView style={[styles.avatarWrapper, { borderColor: theme.background }]}>
            {user?.user_metadata?.avatar_url ? (
              <ThemedView style={[styles.avatar, { backgroundColor: theme.primary }]}>
                <ThemedText style={{ fontSize: 48, color: theme.primaryContrast }}>
                  {user.user_metadata.avatar_url.startsWith('http')
                    ? '🖼️'
                    : displayName?.[0]?.toUpperCase() ||
                      user?.email?.[0]?.toUpperCase() ||
                      'U'}
                </ThemedText>
              </ThemedView>
            ) : (
              <ThemedView
                style={[
                  styles.avatar,
                  styles.avatarPlaceholder,
                  { backgroundColor: theme.backgroundElement },
                ]}
              >
                <ThemedText style={{ fontSize: 48, fontWeight: '600', color: theme.text }}>
                  {displayName?.[0]?.toUpperCase() ||
                    user?.email?.[0]?.toUpperCase() ||
                    'U'}
                </ThemedText>
              </ThemedView>
            )}
          </ThemedView>
        </ThemedView>

        {/* Name and email */}
        <ThemedView style={styles.infoSection}>
          <ThemedText variant="title" style={styles.name}>
            {displayName || user?.email || t('common.appName')}
          </ThemedText>
          <ThemedText variant="muted">{user?.email || ''}</ThemedText>
          {areaName ? <ThemedText variant="muted">{areaName}</ThemedText> : null}
          {profile?.bio ? <ThemedText variant="muted">{profile.bio}</ThemedText> : null}
        </ThemedView>

        {/* Action buttons */}
        <ThemedView style={styles.actionsSection}>
          <ThemedButton
            title={t('profile.myListings')}
            onPress={handleMyListings}
            variant="outline"
            fullWidth
          />
          <ThemedButton
            title={t('profile.edit')}
            onPress={handleEditProfile}
            variant="outline"
            fullWidth
          />
        </ThemedView>

        {/* Settings & Logout */}
        <ThemedView style={styles.settingsSection}>
          <ThemedButton
            title={t('profile.settings')}
            onPress={() => router.push('/profile/settings' as any)}
            variant="outline"
            fullWidth
          />
          <ThemedButton
            title={t('profile.logout')}
            onPress={handleSignOut}
            variant="secondary"
            fullWidth
          />
        </ThemedView>
      </ThemedView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.four,
    paddingTop: Spacing.two,
  },
  avatarSection: {
    alignItems: 'center',
    marginTop: Spacing.two,
  },
  avatarWrapper: { width: 100, height: 100, borderRadius: 50, borderWidth: 3 },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarPlaceholder: {},
  infoSection: {
    alignItems: 'center',
    gap: Spacing.half,
    marginTop: Spacing.two,
  },
  name: {
    textAlign: 'center',
  },
  actionsSection: {
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  settingsSection: {
    gap: Spacing.two,
    marginTop: Spacing.four,
    paddingTop: Spacing.four,
    borderTopWidth: 1,
  },
});
