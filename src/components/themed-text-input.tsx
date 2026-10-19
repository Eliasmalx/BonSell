import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';

import { CharacterCount } from '@/components/character-count';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { typeScale } from '@/theme/tokens';

export type ThemedTextInputProps = TextInputProps & {
  label?: string;
  error?: string | null;
  /** Shows "count/maxLength characters" under the field, next to the error. Needs maxLength. */
  showCharacterCount?: boolean;
};

export function ThemedTextInput({
  label,
  error,
  showCharacterCount = false,
  style,
  ...props
}: ThemedTextInputProps) {
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;
  const errorText = error ? (
    <ThemedText variant="muted" style={[styles.errorText, { color: theme.danger }]}>
      {error}
    </ThemedText>
  ) : null;
  const counter =
    showCharacterCount && props.maxLength !== undefined ? (
      <CharacterCount count={props.value?.length ?? 0} max={props.maxLength} />
    ) : null;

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
      {counter ? (
        // One row under the field: the error on the left, the counter on the right.
        <View style={styles.footer}>
          <View style={styles.footerError}>{errorText}</View>
          {counter}
        </View>
      ) : (
        errorText
      )}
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
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  footerError: {
    flex: 1,
  },
});
