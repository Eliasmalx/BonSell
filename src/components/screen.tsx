import { StyleSheet, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSegments } from 'expo-router';

import { AppHeader } from '@/components/app-header';
import { ResponsiveContainer } from '@/components/responsive-container';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

export type ScreenProps = ViewProps & {
  title?: string;
  showBack?: boolean;
};

/** Base screen container: themed background, safe area and max content width. */
export function Screen({ title, showBack, style, children, ...rest }: ScreenProps) {
  const segments = useSegments();
  const route = segments[1];
  const rootTabs = ['index', 'favorites', 'chat', 'profile', 'publish'];
  const isRootTab = segments[0] === '(tabs)' && (!route || rootTabs.includes(route));
  const shouldShowBack = showBack ?? Boolean(title && !isRootTab);

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={['top']}>
        <AppHeader title={title} showBack={shouldShowBack} />
        <ResponsiveContainer style={[styles.content, style]} {...rest}>
          {title && !shouldShowBack ? (
            <ThemedText variant="title" style={styles.title}>
              {title}
            </ThemedText>
          ) : null}
          {children}
        </ResponsiveContainer>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingTop: Spacing.three,
  },
  title: {
    marginBottom: Spacing.three,
  },
});
