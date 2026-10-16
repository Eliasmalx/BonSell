import { Image, ImageSourcePropType, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

type BrandMarkProps = {
  appName: string;
  logoSource?: ImageSourcePropType;
};

/**
 * Temporary text fallback for the future product logo.
 * The logo can be introduced later without changing Home's layout.
 */
export function BrandMark({ appName, logoSource }: BrandMarkProps) {
  return (
    <View style={styles.container} accessibilityRole="image" accessibilityLabel={appName}>
      {logoSource ? (
        <Image source={logoSource} style={styles.logo} resizeMode="contain" />
      ) : (
        <ThemedText variant="title" style={styles.wordmark}>
          {appName}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 44,
    justifyContent: 'center',
  },
  logo: {
    width: 144,
    height: 44,
  },
  wordmark: {
    marginBottom: Spacing.half,
  },
});
