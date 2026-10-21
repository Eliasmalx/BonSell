import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ScrollView } from 'react-native';

import { AreaPicker } from '@/components/area-picker';
import { FormScrollView } from '@/components/form-scroll-view';
import { PhotoPicker } from '@/components/photo-picker';
import { ThemedButton } from '@/components/themed-button';
import { ThemedCheckbox } from '@/components/themed-checkbox';
import { ThemedSelect } from '@/components/themed-select';
import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { useCategories } from '@/hooks/use-categories';
import {
  LISTING_DESCRIPTION_MAX,
  LISTING_TITLE_MAX,
  categoryHasCondition,
  listingTextLimits,
  type ListingFormErrors,
  type ListingFormField,
  type ListingFormValues,
} from '@/lib/listing-validation';
import { nextPriceInput } from '@/lib/price';
import { radius, spacing, useTheme } from '@/theme/tokens';

const conditionOptions = [
  { value: 'new', labelKey: 'publish.conditions.new' },
  { value: 'like_new', labelKey: 'publish.conditions.likeNew' },
  { value: 'good', labelKey: 'publish.conditions.good' },
  { value: 'fair', labelKey: 'publish.conditions.fair' },
  { value: 'poor', labelKey: 'publish.conditions.poor' },
];

type SectionId = 'photos' | 'details' | 'classification' | 'price';

/** Section holding each field, to scroll to the first error. */
const FIELD_SECTION: Record<ListingFormField, SectionId> = {
  title: 'details',
  description: 'details',
  category: 'classification',
  area: 'classification',
  price: 'price',
};

type PublishFormProps = {
  values: ListingFormValues;
  onChange: <K extends keyof ListingFormValues>(field: K, value: ListingFormValues[K]) => void;
  /** i18n keys per field; shown once the user tried to publish. */
  errors: ListingFormErrors;
  /** Changes on every failed submit, to scroll to this field. */
  scrollTarget: { field: ListingFormField; attempt: number } | null;
  maxImages: number;
  images: readonly string[];
  addingImages: boolean;
  onAddImages: () => void;
  onRemoveImage: (uri: string) => void;
  onMakeCover: (uri: string) => void;
  submitting: boolean;
  /** "Publish", the current step while publishing, or "Retry". */
  submitLabel: string;
  /** Form-level message (photo or publish errors). */
  message: string | null;
  onSubmit: () => void;
};

/** Publish form: photos, details, category/area/condition and price, in that order. */
export function PublishForm({
  values,
  onChange,
  errors,
  scrollTarget,
  maxImages,
  images,
  addingImages,
  onAddImages,
  onRemoveImage,
  onMakeCover,
  submitting,
  submitLabel,
  message,
  onSubmit,
}: PublishFormProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  // Ids come from the database: they are not guaranteed to match across environments.
  const {
    data: categories = [],
    isError: categoriesFailed,
    refetch: refetchCategories,
  } = useCategories();
  const scrollRef = useRef<ScrollView>(null);
  const sectionY = useRef<Partial<Record<SectionId, number>>>({});
  const errorText = (field: ListingFormField) =>
    errors[field] ? t(errors[field], listingTextLimits) : null;

  const selectedSlug = categories.find((category) => category.id === values.categoryId)?.slug;
  const showCondition = categoryHasCondition(selectedSlug);

  useEffect(() => {
    if (!scrollTarget) return;
    const y = sectionY.current[FIELD_SECTION[scrollTarget.field]];
    if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(0, y - spacing.two) });
  }, [scrollTarget]);

  const section = (id: SectionId, icon: IconName, heading: string, children: ReactNode) => (
    <View
      onLayout={(event) => {
        sectionY.current[id] = event.nativeEvent.layout.y;
      }}
      style={[styles.section, { borderColor: colors.border, backgroundColor: colors.surface }]}
    >
      <View style={styles.sectionHeader}>
        <Ionicons name={icon} size={20} color={colors.primary} />
        <ThemedText variant="subtitle" accessibilityRole="header">
          {heading}
        </ThemedText>
      </View>
      {children}
    </View>
  );

  return (
    <FormScrollView ref={scrollRef} contentContainerStyle={styles.container}>
      {section(
        'photos',
        'images-outline',
        t('publish.photosHeading', { count: images.length, max: maxImages }),
        <>
          <PhotoPicker
            images={images}
            max={maxImages}
            adding={addingImages}
            disabled={submitting}
            onAdd={onAddImages}
            onRemove={onRemoveImage}
            onMakeCover={onMakeCover}
          />
          <ThemedText variant="bodySmall">
            {images.length > 1 ? t('publish.coverHintMany') : t('publish.coverHint')}
          </ThemedText>
        </>,
      )}

      {section(
        'details',
        'create-outline',
        t('publish.detailsHeading'),
        <>
          <View>
            <ThemedTextInput
              label={t('publish.titleLabel')}
              placeholder={t('publish.titlePlaceholder')}
              value={values.title}
              onChangeText={(text) => onChange('title', text)}
              autoCapitalize="sentences"
              maxLength={LISTING_TITLE_MAX}
              showCharacterCount
              error={errorText('title')}
            />
          </View>
          <View>
            <ThemedTextInput
              label={t('publish.descriptionLabel')}
              placeholder={t('publish.descriptionPlaceholder')}
              value={values.description}
              onChangeText={(text) => onChange('description', text)}
              maxLength={LISTING_DESCRIPTION_MAX}
              multiline
              numberOfLines={4}
              style={styles.descriptionInput}
              showCharacterCount
              error={errorText('description')}
            />
          </View>
        </>,
      )}

      {section(
        'classification',
        'options-outline',
        t('publish.classificationHeading'),
        <>
          <ChipField label={t('publish.categoryLabel')} error={errorText('category')}>
            {categoriesFailed ? (
              <View style={styles.categoriesError}>
                <ThemedText variant="muted">{t('home.categoriesError')}</ThemedText>
                <ThemedButton
                  title={t('home.retry')}
                  onPress={() => void refetchCategories()}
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
          <ChipField label={t('publish.areaLabel')} error={errorText('area')}>
            <AreaPicker value={values.areaId} onChange={(id) => onChange('areaId', id)} />
          </ChipField>
          {showCondition ? (
            <ChipField label={t('publish.conditionOptional')} error={null}>
              <ThemedSelect
                value={values.condition}
                onChange={(value) =>
                  // Tapping the selected condition again clears it (it is optional).
                  onChange('condition', value === values.condition ? null : value)
                }
                accessibilityLabel={t('publish.conditionLabel')}
                options={conditionOptions.map((option) => ({
                  value: option.value,
                  label: t(option.labelKey),
                }))}
              />
            </ChipField>
          ) : null}
        </>,
      )}

      {section(
        'price',
        'pricetag-outline',
        t('publish.priceLabel'),
        <>
          <ThemedTextInput
            accessibilityLabel={t('publish.priceLabel')}
            placeholder={t('publish.pricePlaceholder')}
            value={values.price}
            onChangeText={(text) => onChange('price', nextPriceInput(values.price, text))}
            keyboardType="decimal-pad"
            error={errorText('price')}
          />
          <ThemedText variant="bodySmall">{t('publish.priceHint')}</ThemedText>
          <ThemedCheckbox
            label={t('publish.negotiableLabel')}
            checked={values.isNegotiable}
            onChange={(checked) => onChange('isNegotiable', checked)}
          />
        </>,
      )}

      {message ? (
        <View
          style={[styles.message, { borderColor: colors.error }]}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <Ionicons name="alert-circle" size={20} color={colors.error} />
          <ThemedText style={[styles.messageText, { color: colors.error }]}>{message}</ThemedText>
        </View>
      ) : null}
      <ThemedButton title={submitLabel} onPress={onSubmit} disabled={submitting} fullWidth />
    </FormScrollView>
  );
}

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Label, chip group and its error. */
function ChipField({
  label,
  error,
  children,
}: {
  label: string;
  error: string | null;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.chipField}>
      <ThemedText variant="label">{label}</ThemedText>
      {children}
      {error ? (
        <ThemedText variant="bodySmall" style={{ color: colors.error }}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.four, gap: spacing.three, paddingBottom: spacing.six },
  section: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.three, gap: spacing.three },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.two },
  descriptionInput: { minHeight: 112, textAlignVertical: 'top' },
  chipField: { gap: spacing.two },
  categoriesError: { gap: spacing.two, alignItems: 'flex-start' },
  message: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.two,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.three,
  },
  messageText: { flex: 1 },
});
