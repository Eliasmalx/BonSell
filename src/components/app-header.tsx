import { Ionicons } from '@expo/vector-icons';
import { Href, Link, router, usePathname } from 'expo-router';
import { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { HeaderAction } from '@/components/header-action';
import { Logo, logoSize, type LogoVariant } from '@/components/logo';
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

/** Logo height in the header (smallest height that keeps the full logo at its 120 px minimum). */
export const HEADER_LOGO_HEIGHT = 33;
const HEADER_ACTION_SIZE = 44;
/** Width kept free for the screen title before the logo falls back to the mark. */
const MIN_TITLE_WIDTH = 120;

/** Width the logo takes including its clear space (a quarter of its height per side). */
function logoFootprint(variant: LogoVariant) {
  const size = logoSize(variant, HEADER_LOGO_HEIGHT);
  return size.width + size.height / 2;
}

/**
 * Full logo when it fits next to the back button and the title; otherwise the
 * mark only, so neither the logo nor the title gets squeezed.
 */
export function headerLogoVariant(
  contentWidth: number,
  { hasBack, hasTitle }: { hasBack: boolean; hasTitle: boolean },
): LogoVariant {
  const reserved =
    (hasBack ? HEADER_ACTION_SIZE + Spacing.one : 0) +
    (hasTitle ? MIN_TITLE_WIDTH + Spacing.one : 0);
  return contentWidth - reserved >= logoFootprint('full') ? 'full' : 'mark';
}

export function AppHeader({ title, showBack = false }: AppHeaderProps) {
  const { t } = useTranslation();
  const { isDesktop, width, horizontalPadding } = useResponsiveLayout();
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

  const homeLink = (variant: LogoVariant) => (
    <Link href="/" replace asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={t('brand.logoLabel')}
        accessibilityHint={t('brand.homeHint')}
        style={styles.homeLink}
        testID="header-home-link"
      >
        <Logo variant={variant} height={HEADER_LOGO_HEIGHT} />
      </Pressable>
    </Link>
  );

  if (!isDesktop) {
    const hasTitle = showBack && Boolean(title);
    const variant = headerLogoVariant(width - 2 * horizontalPadding, {
      hasBack: showBack,
      hasTitle,
    });

    return (
      <View
        style={[
          styles.mobileHeader,
          { borderBottomColor: theme.border, paddingHorizontal: horizontalPadding },
        ]}
      >
        {showBack ? (
          <HeaderAction accessibilityLabel={t('common.back')} onPress={goBack} theme={theme}>
            <Ionicons name="arrow-back" size={22} color={theme.text} />
          </HeaderAction>
        ) : null}
        {homeLink(variant)}
        {hasTitle ? (
          <ThemedText variant="subtitle" numberOfLines={1} style={styles.mobileTitle}>
            {title}
          </ThemedText>
        ) : null}
      </View>
    );
  }

  return (
    <View
      style={[
        styles.desktopHeader,
        { backgroundColor: theme.surface, borderBottomColor: theme.border },
      ]}
    >
      {homeLink('full')}
      {showBack ? (
        <HeaderAction accessibilityLabel={t('common.back')} onPress={goBack} theme={theme}>
          <Ionicons name="arrow-back" size={20} color={theme.text} />
        </HeaderAction>
      ) : null}
      <View style={styles.nav}>
        {navItems.map((item) => {
          const active =
            item.href === '/(tabs)'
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
              <Ionicons
                name={item.icon}
                size={18}
                color={active ? theme.primary : theme.textSecondary}
              />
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
  homeLink: { minHeight: HEADER_ACTION_SIZE, justifyContent: 'center' },
  nav: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.one,
    marginLeft: Spacing.four,
    flex: 1,
  },
  mobileHeader: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    gap: Spacing.one,
  },
  mobileTitle: { flex: 1, minWidth: 0 },
});
