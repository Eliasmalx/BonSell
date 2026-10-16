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
      contentContainerStyle={styles.content}
      accessibilityLabel={t('home.categories')}
    >
      <Pressable
        onPress={() => onSelect(null)}
        accessibilityRole="button"
        accessibilityLabel={t('home.allCategories')}
        accessibilityState={{ selected: selectedId === null }}
        style={({ pressed }) => [
          styles.item,
          {
            backgroundColor: selectedId === null ? theme.primary : theme.backgroundElement,
            borderColor: selectedId === null ? theme.primary : theme.border,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <Ionicons
          name="grid-outline"
          size={22}
          color={selectedId === null ? theme.primaryContrast : theme.primary}
        />
        <ThemedText
          variant="label"
          style={{ color: selectedId === null ? theme.primaryContrast : theme.text }}
        >
          {t('home.allCategories')}
        </ThemedText>
      </Pressable>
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
              size={22}
              color={selected ? theme.primaryContrast : theme.primary}
            />
            <ThemedText
              variant="label"
              style={{ color: selected ? theme.primaryContrast : theme.text }}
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
  content: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.one,
  },
  item: {
    minHeight: 76,
    minWidth: 76,
    maxWidth: 132,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
    borderRadius: Radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
  },
});
