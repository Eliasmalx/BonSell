import { StyleSheet, Text, type TextProps } from 'react-native';

import { Colors, Fonts } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export type TextVariant = 'default' | 'title' | 'subtitle' | 'muted' | 'label';

export type ThemedTextProps = TextProps & {
  variant?: TextVariant;
};

export function ThemedText({ variant = 'default', style, ...rest }: ThemedTextProps) {
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;
  const color = variant === 'muted' ? theme.textSecondary : theme.text;

  return <Text {...rest} style={[styles[variant], { color }, style]} />;
}

const styles = StyleSheet.create({
  default: { fontFamily: Fonts?.sans, fontSize: 16, lineHeight: 24 },
  title: { fontFamily: Fonts?.sans, fontSize: 28, lineHeight: 34, fontWeight: '700' },
  subtitle: { fontFamily: Fonts?.sans, fontSize: 20, lineHeight: 26, fontWeight: '600' },
  muted: { fontFamily: Fonts?.sans, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: Fonts?.sans, fontSize: 13, lineHeight: 18, fontWeight: '600' },
});
