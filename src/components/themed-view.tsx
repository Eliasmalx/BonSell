import { View, type ViewProps } from 'react-native';

import { useTheme } from '@/theme/tokens';

export type ThemedViewProps = ViewProps & {
  surface?: boolean;
};

export function ThemedView({ style, surface = false, ...rest }: ThemedViewProps) {
  const { colors: theme } = useTheme();

  return (
    <View
      {...rest}
      style={[{ backgroundColor: surface ? theme.surface : theme.background }, style]}
    />
  );
}
