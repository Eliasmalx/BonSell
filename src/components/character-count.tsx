import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { spacing, useTheme } from '@/theme/tokens';

type CharacterCountProps = {
  count: number;
  max: number;
};

/**
 * "37/100 characters"; turns to the error color at the limit. Rendered by
 * ThemedTextInput (`showCharacterCount`) under its field, next to the error.
 */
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
  counter: { marginTop: spacing.half, textAlign: 'right' },
});
