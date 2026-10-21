import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { FocusPressable } from '@/components/focus-pressable';
import { ThemedText } from '@/components/themed-text';
import { radius, spacing, useTheme } from '@/theme/tokens';

type IconName = ComponentProps<typeof Ionicons>['name'];

type SettingsSectionProps = {
  title: string;
  children: ReactNode;
};

/** Titled group of settings rows rendered on a surface card. */
export function SettingsSection({ title, children }: SettingsSectionProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.section}>
      <ThemedText variant="caption" style={styles.sectionTitle} accessibilityRole="header">
        {title.toUpperCase()}
      </ThemedText>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {children}
      </View>
    </View>
  );
}

type SettingsRowProps = {
  label: string;
  icon?: IconName;
  description?: string;
  /** Short value shown before the chevron (e.g. "3 active"). */
  value?: string;
  /** Custom trailing control (e.g. a Switch); replaces value and chevron. */
  trailing?: ReactNode;
  /** Content rendered under the label (e.g. option chips). */
  children?: ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  /** Draws a divider above the row; false for the first row of a section. */
  divider?: boolean;
  testID?: string;
};

/** One line of a settings list: icon, label, optional value and a chevron when tappable. */
export function SettingsRow({
  label,
  icon,
  description,
  value,
  trailing,
  children,
  onPress,
  destructive = false,
  divider = true,
  testID,
}: SettingsRowProps) {
  const { colors } = useTheme();
  const tint = destructive ? colors.error : colors.text;

  const content = (
    <>
      <View style={styles.row}>
        {icon ? (
          <Ionicons name={icon} size={22} color={destructive ? colors.error : colors.primary} />
        ) : null}
        <View style={styles.text}>
          <ThemedText variant="body" style={{ color: tint }}>
            {label}
          </ThemedText>
          {description ? <ThemedText variant="bodySmall">{description}</ThemedText> : null}
        </View>
        {trailing ??
          (value ? (
            <ThemedText variant="bodySmall" numberOfLines={1} style={styles.value}>
              {value}
            </ThemedText>
          ) : null)}
        {onPress && !trailing && !destructive ? (
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        ) : null}
      </View>
      {children}
    </>
  );

  const rowStyle = [
    styles.container,
    divider && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  ];

  if (!onPress) {
    return (
      <View style={rowStyle} testID={testID}>
        {content}
      </View>
    );
  }

  return (
    <FocusPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      testID={testID}
      style={({ pressed }) => [rowStyle, pressed && { backgroundColor: colors.primarySoft }]}
    >
      {content}
    </FocusPressable>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.two },
  sectionTitle: { paddingHorizontal: spacing.one, letterSpacing: 0.5 },
  card: { borderWidth: 1, borderRadius: radius.lg, overflow: 'hidden' },
  container: {
    minHeight: 52,
    justifyContent: 'center',
    paddingHorizontal: spacing.three,
    paddingVertical: spacing.three,
    gap: spacing.two,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.three },
  text: { flex: 1, minWidth: 0, gap: spacing.half },
  value: { flexShrink: 1, maxWidth: '50%', textAlign: 'right' },
});
