import { ComponentProps, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { CategoryChip } from '@/components/category-chip';
import { CategoryScrollArrow } from '@/components/category-scroll-arrow';
import { Colors, Spacing } from '@/constants/theme';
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
  const scrollRef = useRef<ScrollView>(null);
  const [offset, setOffset] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const canScrollPrevious = offset > 2;
  const canScrollNext = offset + viewportWidth < contentWidth - 2;
  const scrollBy = (distance: number) => {
    scrollRef.current?.scrollTo({ x: Math.max(0, offset + distance), animated: true });
  };

  return (
    <View style={styles.wrapper}>
      {Platform.OS === 'web' && canScrollPrevious ? (
        <CategoryScrollArrow direction="previous" label={t('common.previous')} onPress={() => scrollBy(-180)} theme={theme} />
      ) : null}
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        accessibilityLabel={t('home.categories')}
        decelerationRate="fast"
        snapToInterval={124}
        scrollEventThrottle={16}
        onLayout={(event) => setViewportWidth(event.nativeEvent.layout.width)}
        onContentSizeChange={(width) => setContentWidth(width)}
        onScroll={(event) => setOffset(event.nativeEvent.contentOffset.x)}
      >
        {categoryOptions.map((category) => (
          <CategoryChip
            key={category.id}
            label={t(category.labelKey)}
            icon={category.icon}
            selected={selectedId === category.id}
            onPress={() => onSelect(selectedId === category.id ? null : category.id)}
            theme={theme}
          />
        ))}
      </ScrollView>
      {Platform.OS === 'web' && canScrollNext ? (
        <CategoryScrollArrow direction="next" label={t('common.next')} onPress={() => scrollBy(180)} theme={theme} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'relative', flexDirection: 'row', alignItems: 'center' },
  scroll: {
    flex: 1,
    minHeight: 68,
  },
  content: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.two,
    paddingBottom: Spacing.one,
  },
});
