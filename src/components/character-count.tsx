import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { spacing, useTheme } from '@/theme/tokens';

type CharacterCountProps = {
  count: number;
  max: number;
};

/** "37/100 characters" under a text field; turns to the error color at the limit. */
export function CharacterCount({ count, max }: CharacterCountProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <ThemedText
      variant="muted"
      accessibilityLiveRegion="polite"
      style={[styles.counter, count >= max && { color: colors.error }]}
    >
      {t('publish.charCount', { count, max })}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  // Sits close to the field above it, inside forms that use a larger gap.
  counter: { alignSelf: 'flex-end', marginTop: -spacing.two },
});
