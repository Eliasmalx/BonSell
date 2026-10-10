import { StyleSheet, View, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';

export type ScreenProps = ViewProps & {
  title?: string;
};

/** Base screen container: themed background, safe area and max content width. */
export function Screen({ title, style, children, ...rest }: ScreenProps) {
  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={['top']}>
        <View style={[styles.content, style]} {...rest}>
          {title ? (
            <ThemedText variant="title" style={styles.title}>
              {title}
            </ThemedText>
          ) : null}
          {children}
        </View>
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
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
  },
  title: {
    marginBottom: Spacing.three,
  },
});
