import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { radius, spacing, useTheme } from '@/theme/tokens';

/** "Your listing is published", shown once after publishing, with a close button. */
export function PublishedNotice({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View
      style={[styles.notice, { backgroundColor: colors.primarySoft }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
      <ThemedText style={[styles.text, { color: colors.text }]}>{t('publish.created')}</ThemedText>
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={t('common.close')}
        style={styles.close}
      >
        <Ionicons name="close" size={20} color={colors.textSecondary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.two,
    paddingLeft: spacing.three,
    borderRadius: radius.md,
    marginBottom: spacing.three,
  },
  text: { flex: 1, paddingVertical: spacing.two },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
