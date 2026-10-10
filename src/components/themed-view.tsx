import { View, type ViewProps } from 'react-native';

import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export type ThemedViewProps = ViewProps & {
  surface?: boolean;
};

export function ThemedView({ style, surface = false, ...rest }: ThemedViewProps) {
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;

  return (
    <View
      {...rest}
      style={[{ backgroundColor: surface ? theme.backgroundElement : theme.background }, style]}
    />
  );
}
