import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { fontFamily, fontFamilyForWeight, typeScale, useTheme } from '@/theme/tokens';

export type TextVariant =
  | 'default'
  | 'title'
  | 'subtitle'
  | 'muted'
  | 'label'
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'body'
  | 'bodySmall'
  | 'caption';

export type ThemedTextProps = TextProps & {
  variant?: TextVariant;
};

const mutedVariants: readonly TextVariant[] = ['muted', 'bodySmall', 'caption'];

/**
 * Resolves a `fontWeight` override (e.g. `{ fontWeight: '600' }` from a screen)
 * into the matching Plus Jakarta Sans family, so no weight is synthesized.
 */
export function resolveFontStyle(style: TextProps['style']): TextStyle | undefined {
  const flat = StyleSheet.flatten(style);
  if (!flat || flat.fontWeight === undefined) return flat;
  const { fontWeight, ...rest } = flat;
  return { ...rest, fontFamily: rest.fontFamily ?? fontFamilyForWeight(fontWeight) };
}

export function ThemedText({ variant = 'default', style, ...rest }: ThemedTextProps) {
  const { colors: theme } = useTheme();
  const color = mutedVariants.includes(variant) ? theme.textSecondary : theme.text;

  return <Text {...rest} style={[styles[variant], { color }, resolveFontStyle(style)]} />;
}

const styles = StyleSheet.create({
  default: typeScale.body,
  title: typeScale.h1,
  subtitle: typeScale.h3,
  muted: typeScale.bodySmall,
  label: { ...typeScale.caption, fontFamily: fontFamily.semibold },
  display: typeScale.display,
  h1: typeScale.h1,
  h2: typeScale.h2,
  h3: typeScale.h3,
  body: typeScale.body,
  bodySmall: typeScale.bodySmall,
  caption: typeScale.caption,
});
