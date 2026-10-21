import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { radius, spacing, useTheme } from '@/theme/tokens';

type HomeSearchHeroProps = {
  query: string;
  onChangeQuery: (text: string) => void;
  onSubmit: () => void;
  onClear: () => void;
};

/** The brand tagline with the search field: stacked on phones, side by side above. */
export function HomeSearchHero({ query, onChangeQuery, onSubmit, onClear }: HomeSearchHeroProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { mode, isMobile } = useResponsiveLayout();

  return (
    <View style={[styles.hero, !isMobile && styles.heroRow]}>
      <ThemedText
        variant={mode === 'desktop' ? 'display' : mode === 'tablet' ? 'h1' : 'h2'}
        style={!isMobile && styles.taglineRow}
      >
        {t('brand.tagline')}
      </ThemedText>
      <View style={[styles.searchBar, !isMobile && styles.searchBarRow]}>
        <ThemedTextInput
          placeholder={t('home.searchPlaceholder')}
          value={query}
          onChangeText={onChangeQuery}
          onSubmitEditing={onSubmit}
          returnKeyType="search"
          accessibilityLabel={t('home.searchPlaceholder')}
          style={styles.searchInput}
        />
        {query ? (
          <Pressable
            onPress={onClear}
            style={styles.clearButton}
            accessibilityRole="button"
            accessibilityLabel={t('home.clearSearch')}
          >
            <Ionicons name="close-circle" size={22} color={colors.textSecondary} />
          </Pressable>
        ) : null}
        <Pressable
          onPress={onSubmit}
          style={({ pressed }) => [
            styles.searchButton,
            { backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 },
          ]}
          accessibilityRole="button"
          accessibilityLabel={t('home.search')}
        >
          <Ionicons name="search-outline" size={22} color={colors.primaryContrast} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { gap: spacing.three },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.four,
  },
  taglineRow: { flex: 1, minWidth: 0 },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.two },
  // Shorter search next to the tagline on tablet and desktop.
  searchBarRow: { flexBasis: 440, flexShrink: 1, minWidth: 280 },
  searchInput: { flex: 1 },
  clearButton: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  searchButton: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
