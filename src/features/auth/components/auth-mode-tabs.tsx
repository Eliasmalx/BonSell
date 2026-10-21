import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { AuthMode } from '@/lib/auth-validation';
import { radius, spacing, useTheme } from '@/theme/tokens';

/** "Sign in" / "Create account" tabs of the email form. */
export function AuthModeTabs({
  value,
  onChange,
}: {
  value: AuthMode;
  onChange: (mode: AuthMode) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View style={[styles.segment, { borderColor: colors.border }]} accessibilityRole="tablist">
      {(['signIn', 'signUp'] as const).map((tab) => {
        const selected = value === tab;
        const label = t(tab === 'signIn' ? 'auth.signin.tab' : 'auth.signin.tabSignUp');
        return (
          <Pressable
            key={tab}
            style={[styles.item, selected && { backgroundColor: colors.primarySoft }]}
            onPress={() => onChange(tab)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={label}
          >
            <ThemedText
              variant="label"
              style={{ color: selected ? colors.onPrimarySoft : colors.textSecondary }}
            >
              {label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  segment: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: radius.md,
    overflow: 'hidden',
    marginBottom: spacing.two,
  },
  item: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.two,
  },
});
