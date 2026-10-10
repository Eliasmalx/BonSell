import { StyleSheet, TextInput, TextInputProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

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
          { borderColor: error ? theme.danger : theme.border },
          style,
        ]}
      />
      {error ? <ThemedText variant="muted" style={styles.errorText}>{error}</ThemedText> : null}
    </>
  );
}

const styles = StyleSheet.create({
  label: {
    marginBottom: Spacing.half,
  },
  input: {
    backgroundColor: Colors.light.backgroundElement,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
    color: Colors.light.text,
  },
  errorText: {
    marginTop: Spacing.half,
    color: Colors.light.danger,
  },
});