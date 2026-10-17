import { Ionicons } from '@expo/vector-icons';
import { Href, router, usePathname } from 'expo-router';
import { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { BrandMark } from '@/components/brand-mark';
import { HeaderAction } from '@/components/header-action';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { useAuth } from '@/lib/auth-provider';

type AppHeaderProps = {
  title?: string;
  showBack?: boolean;
};

type NavItem = {
  href: Href;
  labelKey: 'tabs.home' | 'tabs.favorites' | 'tabs.chat' | 'tabs.profile';
  icon: ComponentProps<typeof Ionicons>['name'];
};

const navItems: NavItem[] = [
  { href: '/(tabs)', labelKey: 'tabs.home', icon: 'home-outline' },
  { href: '/(tabs)/favorites', labelKey: 'tabs.favorites', icon: 'heart-outline' },
  { href: '/(tabs)/chat', labelKey: 'tabs.chat', icon: 'chatbubbles-outline' },
  { href: '/(tabs)/profile', labelKey: 'tabs.profile', icon: 'person-outline' },
];

export function AppHeader({ title, showBack = false }: AppHeaderProps) {
  const { t } = useTranslation();
  const { isDesktop } = useResponsiveLayout();
  const { user } = useAuth();
  const pathname = usePathname();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)' as Href);
    }
  };

  if (!isDesktop) {
    if (!showBack) return null;
    return (
      <View style={[styles.mobileHeader, { borderBottomColor: theme.border }]}>
        <HeaderAction accessibilityLabel={t('common.back')} onPress={goBack} theme={theme}>
          <Ionicons name="arrow-back" size={22} color={theme.text} />
        </HeaderAction>
        <ThemedText variant="subtitle" numberOfLines={1} style={styles.mobileTitle}>
          {title}
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={[styles.desktopHeader, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
      <Pressable
        onPress={() => router.replace('/(tabs)' as Href)}
        accessibilityRole="button"
        accessibilityLabel={t('tabs.home')}
        style={styles.brand}
      >
        <BrandMark appName={t('common.appName')} />
      </Pressable>
      {showBack ? (
        <HeaderAction accessibilityLabel={t('common.back')} onPress={goBack} theme={theme}>
          <Ionicons name="arrow-back" size={20} color={theme.text} />
        </HeaderAction>
      ) : null}
      <View style={styles.nav}>
        {navItems.map((item) => {
          const active = item.href === '/(tabs)'
            ? pathname === '/' || pathname === '/(tabs)'
            : pathname.includes(String(item.href).replace('/(tabs)', ''));
          return (
            <HeaderAction
              key={item.labelKey}
              accessibilityLabel={t(item.labelKey)}
              active={active}
              onPress={() => router.push(item.href)}
              theme={theme}
            >
              <Ionicons name={item.icon} size={18} color={active ? theme.primary : theme.textSecondary} />
              <ThemedText variant="label" style={{ color: active ? theme.primary : theme.text }}>
                {t(item.labelKey)}
              </ThemedText>
            </HeaderAction>
          );
        })}
      </View>
      {user ? (
        <HeaderAction
          accessibilityLabel={t('tabs.publish')}
          onPress={() => router.push('/(tabs)/publish' as Href)}
          theme={theme}
          active
          emphasis
        >
          <Ionicons name="add" size={18} color={theme.primaryContrast} />
          <ThemedText variant="label" style={{ color: theme.primaryContrast }}>
            {t('tabs.publish')}
          </ThemedText>
        </HeaderAction>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  desktopHeader: {
    minHeight: 72,
    width: '100%',
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.five,
    gap: Spacing.two,
  },
  brand: { minHeight: 44, justifyContent: 'center' },
  nav: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, marginLeft: Spacing.four, flex: 1 },
  mobileHeader: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    marginHorizontal: -Spacing.three,
    paddingHorizontal: Spacing.two,
    gap: Spacing.one,
  },
  mobileTitle: { flex: 1 },
});
