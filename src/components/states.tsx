import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { fontFamily } from '@/theme/tokens';
import { useColorScheme } from '@/hooks/use-color-scheme';

type IconName = ComponentProps<typeof Ionicons>['name'];

type StateMessageProps = {
  icon: IconName;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
};

type OptionalIconProps = Omit<StateMessageProps, 'icon'> & { icon?: IconName };

function StateMessage({ icon, title, description, actionLabel, onAction }: StateMessageProps) {
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;

  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={44} color={theme.textSecondary} />
      <ThemedText variant="subtitle" style={styles.title}>
        {title}
      </ThemedText>
      {description ? (
        <ThemedText variant="muted" style={styles.description}>
          {description}
        </ThemedText>
      ) : null}
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: theme.primary, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <ThemedText style={[styles.buttonLabel, { color: theme.primaryContrast }]}>
            {actionLabel}
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

export function EmptyState({ icon = 'file-tray-outline', ...rest }: OptionalIconProps) {
  return <StateMessage icon={icon} {...rest} />;
}

export function ErrorState({ icon = 'alert-circle-outline', ...rest }: OptionalIconProps) {
  return <StateMessage icon={icon} {...rest} />;
}

export function LoadingState({ message }: { message?: string }) {
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={theme.primary} />
      {message ? (
        <ThemedText variant="muted" style={styles.description}>
          {message}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    padding: Spacing.four,
  },
  title: {
    textAlign: 'center',
  },
  description: {
    textAlign: 'center',
  },
  button: {
    marginTop: Spacing.three,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.pill,
  },
  buttonLabel: {
    fontFamily: fontFamily.semibold,
  },
});