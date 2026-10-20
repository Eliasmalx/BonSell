import type { ReactNode } from 'react';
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
  /** A control drawn inside the field on the right (e.g. "show password"), 44 points wide. */
  trailing?: ReactNode;
};

export function ThemedTextInput({
  label,
  error,
  showCharacterCount = false,
  trailing,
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

  const input = (
    <TextInput
      // The visible label names the field for screen readers too.
      accessibilityLabel={label}
      {...props}
      style={[
        styles.input,
        {
          borderColor: error ? theme.danger : theme.border,
          backgroundColor: theme.backgroundElement,
          color: theme.text,
        },
        trailing ? styles.inputWithTrailing : null,
        style,
      ]}
    />
  );

  return (
    <>
      {label ? (
        <ThemedText variant="label" style={styles.label}>
          {label}
        </ThemedText>
      ) : null}
      {trailing ? (
        <View style={styles.trailingWrap}>
          {input}
          <View style={styles.trailing}>{trailing}</View>
        </View>
      ) : (
        input
      )}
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

const TRAILING_WIDTH = 44;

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
  inputWithTrailing: {
    paddingRight: TRAILING_WIDTH,
  },
  trailingWrap: {
    position: 'relative',
  },
  trailing: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: TRAILING_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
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
