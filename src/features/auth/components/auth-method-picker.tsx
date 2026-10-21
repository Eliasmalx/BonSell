import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { radius, spacing, useTheme } from '@/theme/tokens';

export type AuthMethod = 'email' | 'phone';

/** Two independent ways in: email + password, or phone + SMS code. */
export function AuthMethodPicker({
  value,
  onChange,
}: {
  value: AuthMethod;
  onChange: (method: AuthMethod) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View style={styles.methods} accessibilityRole="radiogroup">
      {(['email', 'phone'] as const).map((option) => {
        const selected = value === option;
        return (
          <Pressable
            key={option}
            onPress={() => onChange(option)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            style={[
              styles.method,
              {
                borderColor: selected ? colors.primary : colors.border,
                backgroundColor: selected ? colors.primarySoft : 'transparent',
              },
            ]}
          >
            <Ionicons
              name={option === 'email' ? 'mail-outline' : 'phone-portrait-outline'}
              size={18}
              color={selected ? colors.primary : colors.textSecondary}
            />
            <ThemedText
              variant="label"
              style={{ color: selected ? colors.onPrimarySoft : colors.textSecondary }}
            >
              {t(option === 'email' ? 'auth.methodEmail' : 'auth.methodPhone')}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  methods: { flexDirection: 'row', gap: spacing.two },
  method: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.one,
    paddingHorizontal: spacing.two,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
});
