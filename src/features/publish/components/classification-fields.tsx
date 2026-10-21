import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AreaPicker } from '@/components/area-picker';
import { ThemedButton } from '@/components/themed-button';
import { ThemedSelect } from '@/components/themed-select';
import { ThemedText } from '@/components/themed-text';
import { ChipField } from '@/features/publish/components/form-section';
import { useCategories } from '@/hooks/use-categories';
import { categoryHasCondition, type ListingFormValues } from '@/lib/listing-validation';
import { spacing } from '@/theme/tokens';

const CONDITIONS = [
  { value: 'new', labelKey: 'publish.conditions.new' },
  { value: 'like_new', labelKey: 'publish.conditions.likeNew' },
  { value: 'good', labelKey: 'publish.conditions.good' },
  { value: 'fair', labelKey: 'publish.conditions.fair' },
  { value: 'poor', labelKey: 'publish.conditions.poor' },
];

type ClassificationFieldsProps = {
  values: ListingFormValues;
  onChange: <K extends keyof ListingFormValues>(field: K, value: ListingFormValues[K]) => void;
  categoryError: string | null;
  areaError: string | null;
};

/** Category, area and (for categories where it makes sense) the optional condition. */
export function ClassificationFields(props: ClassificationFieldsProps) {
  const { values, onChange, categoryError, areaError } = props;
  const { t } = useTranslation();
  // Ids come from the database: they are not guaranteed to match across environments.
  const { data: categories = [], isError, refetch } = useCategories();
  const selectedSlug = categories.find((category) => category.id === values.categoryId)?.slug;

  return (
    <>
      <ChipField label={t('publish.categoryLabel')} error={categoryError}>
        {isError ? (
          <View style={styles.categoriesError}>
            <ThemedText variant="muted">{t('home.categoriesError')}</ThemedText>
            <ThemedButton
              title={t('home.retry')}
              onPress={() => void refetch()}
              variant="outline"
            />
          </View>
        ) : null}
        <ThemedSelect
          value={values.categoryId}
          onChange={(id) => {
            onChange('categoryId', id);
            const slug = categories.find((category) => category.id === id)?.slug;
            if (!categoryHasCondition(slug)) onChange('condition', null);
          }}
          accessibilityLabel={t('publish.categoryLabel')}
          options={categories.map((category) => ({
            value: category.id,
            label: t(`categories.${category.slug}`, { defaultValue: category.slug }),
          }))}
        />
      </ChipField>
      <ChipField label={t('publish.areaLabel')} error={areaError}>
        <AreaPicker value={values.areaId} onChange={(id) => onChange('areaId', id)} />
      </ChipField>
      {categoryHasCondition(selectedSlug) ? (
        <ChipField label={t('publish.conditionOptional')} error={null}>
          <ThemedSelect
            value={values.condition}
            onChange={(value) =>
              // Tapping the selected condition again clears it (it is optional).
              onChange('condition', value === values.condition ? null : value)
            }
            accessibilityLabel={t('publish.conditionLabel')}
            options={CONDITIONS.map((option) => ({
              value: option.value,
              label: t(option.labelKey),
            }))}
          />
        </ChipField>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  categoriesError: { gap: spacing.two, alignItems: 'flex-start' },
});
