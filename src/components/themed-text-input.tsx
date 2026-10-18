import { StyleSheet, TextInput, TextInputProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { typeScale } from '@/theme/tokens';

export type ThemedTextInputProps = TextInputProps & {
  label?: string;
  error?: string | null;
};

export function ThemedTextInput({
  label,
  error,
  style,
  ...props
}: ThemedTextInputProps) {
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;

  return (
    <>
      {label ? (
        <ThemedText variant="label" style={styles.label}>
          {label}
        </ThemedText>
      ) : null}
      <TextInput
        {...props}
        style={[
          styles.input,
          {
            borderColor: error ? theme.danger : theme.border,
            backgroundColor: theme.backgroundElement,
            color: theme.text,
          },
          style,
        ]}
      />
      {error ? <ThemedText variant="muted" style={[styles.errorText, { color: theme.danger }]}>{error}</ThemedText> : null}
    </>
  );
}

const styles = StyleSheet.create({
  label: {
    marginBottom: Spacing.half,
  },
  input: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontFamily: typeScale.body.fontFamily,
    fontSize: typeScale.body.fontSize,
  },
  errorText: {
    marginTop: Spacing.half,
  },
});