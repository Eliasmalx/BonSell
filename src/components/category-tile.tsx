import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { Fonts } from '@/constants/theme';
import type { CategoryIconName } from '@/hooks/use-categories';
import { radius, spacing, typography, useTheme } from '@/theme/tokens';

export const CATEGORY_TILE_WIDTH = 84;
const ICON_BOX_SIZE = 56;
const ICON_SIZE = 26;
const DOT_SIZE = 12;

const isWeb = Platform.OS === 'web';

// Web-only style props (react-native-web) that are not part of the RN style types.
const webInteractive = (isWeb
  ? { cursor: 'pointer', transitionProperty: 'transform, box-shadow', transitionDuration: '150ms' }
  : {}) as ViewStyle;

type CategoryTileProps = {
  label: string;
  icon: CategoryIconName;
  selected: boolean;
  onPress: () => void;
  /** Secondary line under the label, e.g. the listing count. */
  caption?: string;
  accessibilityLabel?: string;
};

export function CategoryTile({
  label,
  icon,
  selected,
  onPress,
  caption,
  accessibilityLabel,
}: CategoryTileProps) {
  const { colors } = useTheme();
  const [focusVisible, setFocusVisible] = useState(false);

  return (
    <Pressable
      onPress={onPress}
      onFocus={
        isWeb
          ? (event) => {
              const target = event.target as unknown as { matches?: (selector: string) => boolean };
              setFocusVisible(target.matches?.(':focus-visible') ?? true);
            }
          : undefined
      }
      onBlur={isWeb ? () => setFocusVisible(false) : undefined}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel ?? label}
      style={(state) => {
        const hovered = isWeb && (state as { hovered?: boolean }).hovered;
        return [
          styles.tile,
          webInteractive,
          hovered && {
            transform: [{ translateY: -2 }],
            shadowColor: colors.primary,
            shadowOpacity: 0.18,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 4 },
          },
          focusVisible && {
            outlineColor: colors.primary,
            outlineWidth: 2,
            outlineStyle: 'solid',
            outlineOffset: 2,
          },
        ];
      }}
    >
      {({ pressed }) => (
        <>
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: selected
                  ? pressed
                    ? colors.primaryPressed
                    : colors.primary
                  : pressed
                    ? colors.primarySoftPressed
                    : colors.primarySoft,
              },
            ]}
          >
            <Ionicons
              name={icon}
              size={ICON_SIZE}
              color={selected ? colors.primaryContrast : colors.primary}
            />
            {selected ? (
              <View
                testID="category-tile-selected-dot"
                style={[styles.dot, { backgroundColor: colors.accent, borderColor: colors.background }]}
              />
            ) : null}
          </View>
          <Text
            numberOfLines={2}
            ellipsizeMode="tail"
            style={[
              styles.label,
              {
                color: colors.text,
                fontWeight: selected ? typography.fontWeight.medium : typography.fontWeight.regular,
              },
            ]}
          >
            {label}
          </Text>
          {caption ? (
            <Text numberOfLines={1} style={[styles.caption, { color: colors.textSecondary }]}>
              {caption}
            </Text>
          ) : null}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: CATEGORY_TILE_WIDTH,
    minHeight: 44,
    alignItems: 'center',
    gap: spacing.two,
    paddingVertical: spacing.one,
    borderRadius: radius.lg,
  },
  iconBox: {
    width: ICON_BOX_SIZE,
    height: ICON_BOX_SIZE,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: -DOT_SIZE / 4,
    right: -DOT_SIZE / 4,
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    borderWidth: 2,
  },
  label: {
    alignSelf: 'stretch',
    textAlign: 'center',
    fontFamily: Fonts?.sans,
    fontSize: typography.fontSize.label,
    lineHeight: typography.lineHeight.label,
  },
  caption: {
    alignSelf: 'stretch',
    textAlign: 'center',
    fontFamily: Fonts?.sans,
    fontSize: typography.fontSize.label,
    lineHeight: typography.lineHeight.label,
  },
});
