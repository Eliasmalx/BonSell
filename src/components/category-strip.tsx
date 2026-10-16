import { ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { ThemedText } from '@/components/themed-text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

type IconName = ComponentProps<typeof Ionicons>['name'];

export type CategoryOption = {
  id: string;
  labelKey: string;
  icon: IconName;
};

export const categoryOptions: CategoryOption[] = [
  { id: '1', labelKey: 'categories.housing', icon: 'home-outline' },
  { id: '2', labelKey: 'categories.vehicles', icon: 'car-outline' },
  { id: '3', labelKey: 'categories.boats-diving', icon: 'boat-outline' },
  { id: '4', labelKey: 'categories.jobs', icon: 'briefcase-outline' },
  { id: '5', labelKey: 'categories.services', icon: 'construct-outline' },
  { id: '6', labelKey: 'categories.tech-electronics', icon: 'phone-portrait-outline' },
  { id: '7', labelKey: 'categories.home-garden', icon: 'leaf-outline' },
  { id: '8', labelKey: 'categories.fashion-baby-kids', icon: 'shirt-outline' },
  { id: '9', labelKey: 'categories.pets', icon: 'paw-outline' },
  { id: '10', labelKey: 'categories.flea-market-free', icon: 'pricetag-outline' },
  { id: '11', labelKey: 'categories.events-community', icon: 'calendar-outline' },
];

type CategoryStripProps = {
  selectedId: string | null;
  onSelect: (categoryId: string | null) => void;
};

export function CategoryStrip({ selectedId, onSelect }: CategoryStripProps) {
  const { t } = useTranslation();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.content}
      accessibilityLabel={t('home.categories')}
    >
      {categoryOptions.map((category) => {
        const selected = selectedId === category.id;
        return (
          <Pressable
            key={category.id}
            onPress={() => onSelect(selected ? null : category.id)}
            accessibilityRole="button"
            accessibilityLabel={t(category.labelKey)}
            accessibilityState={{ selected }}
            style={({ pressed }) => [
              styles.item,
              {
                backgroundColor: selected ? theme.primary : theme.backgroundElement,
                borderColor: selected ? theme.primary : theme.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons
              name={category.icon}
              size={18}
              color={selected ? theme.primaryContrast : theme.primary}
            />
            <ThemedText
              variant="label"
              style={[styles.label, { color: selected ? theme.primaryContrast : theme.text }]}
            >
              {t(category.labelKey)}
            </ThemedText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    height: 68,
    flexGrow: 0,
    flexShrink: 0,
  },
  content: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.one,
  },
  item: {
    minHeight: 56,
    minWidth: 72,
    maxWidth: 116,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: Radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
  },
  label: {
    textAlign: 'center',
    lineHeight: 16,
  },
});
