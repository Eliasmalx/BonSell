import { StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts } from '@/constants/theme';
import { typography, useTheme } from '@/theme/tokens';

export type TextVariant = 'default' | 'title' | 'subtitle' | 'muted' | 'label';

export type ThemedTextProps = TextProps & {
  variant?: TextVariant;
};

export function ThemedText({ variant = 'default', style, ...rest }: ThemedTextProps) {
  const { colors: theme } = useTheme();
  const color = variant === 'muted' ? theme.textSecondary : theme.text;

  return <Text {...rest} style={[styles[variant], { color }, style]} />;
}

const styles = StyleSheet.create({
  default: {
    fontFamily: Fonts?.sans,
    fontSize: typography.fontSize.body,
    lineHeight: typography.lineHeight.body,
  },
  title: {
    fontFamily: Fonts?.sans,
    fontSize: typography.fontSize.title,
    lineHeight: typography.lineHeight.title,
    fontWeight: typography.fontWeight.bold,
  },
  subtitle: {
    fontFamily: Fonts?.sans,
    fontSize: typography.fontSize.subtitle,
    lineHeight: typography.lineHeight.subtitle,
    fontWeight: typography.fontWeight.semibold,
  },
  muted: {
    fontFamily: Fonts?.sans,
    fontSize: typography.fontSize.muted,
    lineHeight: typography.lineHeight.muted,
  },
  label: {
    fontFamily: Fonts?.sans,
    fontSize: typography.fontSize.label,
    lineHeight: typography.lineHeight.label,
    fontWeight: typography.fontWeight.semibold,
  },
});
