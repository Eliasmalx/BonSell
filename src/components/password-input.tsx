import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { ThemedTextInput, type ThemedTextInputProps } from '@/components/themed-text-input';
import { useTheme } from '@/theme/tokens';

type PasswordInputProps = Omit<
  ThemedTextInputProps,
  'secureTextEntry' | 'trailing' | 'autoCapitalize' | 'autoCorrect'
> & {
  /** "new" for sign-up and password changes, "current" for signing in. */
  purpose: 'new' | 'current';
};

/** Password field with a "show password" eye button; autofill hints follow `purpose`. */
export function PasswordInput({ purpose, ...props }: PasswordInputProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [visible, setVisible] = useState(false);

  return (
    <ThemedTextInput
      {...props}
      secureTextEntry={!visible}
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete={purpose === 'new' ? 'new-password' : 'current-password'}
      textContentType={purpose === 'new' ? 'newPassword' : 'password'}
      trailing={
        <Pressable
          onPress={() => setVisible((value) => !value)}
          accessibilityRole="button"
          accessibilityLabel={visible ? t('auth.hidePassword') : t('auth.showPassword')}
          style={styles.toggle}
          testID="password-visibility"
        >
          <Ionicons
            name={visible ? 'eye-off-outline' : 'eye-outline'}
            size={22}
            color={colors.textSecondary}
          />
        </Pressable>
      }
    />
  );
}

const styles = StyleSheet.create({
  toggle: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
