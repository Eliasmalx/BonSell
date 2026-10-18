import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { fontFamily, useTheme } from '@/theme/tokens';

type UserAvatarProps = {
  name?: string | null;
  url?: string | null;
  size?: number;
};

/** Profile photo, or the first letter of the name when there is none (or it fails). */
export function UserAvatar({ name, url, size = 48 }: UserAvatarProps) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);
  const frame = { width: size, height: size, borderRadius: size / 2 };

  if (url && !failed) {
    return (
      <Image
        source={{ uri: url }}
        style={[frame, { backgroundColor: colors.primarySoft }]}
        onError={() => setFailed(true)}
        accessibilityIgnoresInvertColors
      />
    );
  }

  return (
    <View style={[styles.initialFrame, frame, { backgroundColor: colors.primarySoft }]}>
      <Text
        style={[
          styles.initial,
          { color: colors.primary, fontSize: size * 0.42, lineHeight: size * 0.5 },
        ]}
      >
        {name?.trim()?.[0]?.toUpperCase() || '?'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  initialFrame: { alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: fontFamily.bold },
});
