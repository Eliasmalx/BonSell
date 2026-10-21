import { StyleSheet, View, type ViewProps } from 'react-native';

import { useResponsiveLayout } from '@/hooks/use-responsive-layout';

export function ResponsiveContainer({ style, ...props }: ViewProps) {
  const { horizontalPadding, maxContentWidth } = useResponsiveLayout();

  return (
    <View
      {...props}
      style={[
        styles.container,
        { maxWidth: maxContentWidth, paddingHorizontal: horizontalPadding },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignSelf: 'center',
  },
});
