import { useState } from 'react';
import { Platform, Pressable, type PressableProps, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/tokens';

/**
 * Pressable that draws a visible focus ring on the web (keyboard navigation).
 * An outline, unlike a border, does not move the layout.
 */
export function FocusPressable({ style, onFocus, onBlur, ...props }: PressableProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const ring: ViewStyle | null =
    Platform.OS === 'web' && focused
      ? { outlineColor: colors.primary, outlineStyle: 'solid', outlineWidth: 2, outlineOffset: 2 }
      : null;

  return (
    <Pressable
      {...props}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      style={(state) => [typeof style === 'function' ? style(state) : style, ring]}
    />
  );
}
