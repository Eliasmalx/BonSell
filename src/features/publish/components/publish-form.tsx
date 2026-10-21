import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, type ScrollView } from 'react-native';

import { FormError } from '@/components/form-error';
import { FormScrollView } from '@/components/form-scroll-view';
import { PhotoPicker } from '@/components/photo-picker';
import { ThemedButton } from '@/components/themed-button';
import { ThemedText } from '@/components/themed-text';
import { ClassificationFields } from '@/features/publish/components/classification-fields';
import { FormSection } from '@/features/publish/components/form-section';
import { DetailsFields, PriceFields } from '@/features/publish/components/listing-text-fields';
import {
  listingTextLimits,
  type ListingFormErrors,
  type ListingFormField,
  type ListingFormValues,
} from '@/lib/listing-validation';
import { spacing } from '@/theme/tokens';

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
export function PublishForm(props: PublishFormProps) {
  const { values, onChange, errors, scrollTarget, images, message } = props;
  const { t } = useTranslation();
  const scrollRef = useRef<ScrollView>(null);
  const sectionY = useRef<Partial<Record<SectionId, number>>>({});
  const errorText = (field: ListingFormField) =>
    errors[field] ? t(errors[field], listingTextLimits) : null;
  const onSectionLayout = useCallback((id: SectionId, y: number) => {
    sectionY.current[id] = y;
  }, []);

  useEffect(() => {
    if (!scrollTarget) return;
    const y = sectionY.current[FIELD_SECTION[scrollTarget.field]];
    if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(0, y - spacing.two) });
  }, [scrollTarget]);

  return (
    <FormScrollView ref={scrollRef} contentContainerStyle={styles.container}>
      <FormSection
        icon="images-outline"
        heading={t('publish.photosHeading', { count: images.length, max: props.maxImages })}
        onLayoutY={(y) => onSectionLayout('photos', y)}
      >
        <PhotoPicker
          images={images}
          max={props.maxImages}
          adding={props.addingImages}
          disabled={props.submitting}
          onAdd={props.onAddImages}
          onRemove={props.onRemoveImage}
          onMakeCover={props.onMakeCover}
        />
        <ThemedText variant="bodySmall">
          {images.length > 1 ? t('publish.coverHintMany') : t('publish.coverHint')}
        </ThemedText>
      </FormSection>

      <FormSection
        icon="create-outline"
        heading={t('publish.detailsHeading')}
        onLayoutY={(y) => onSectionLayout('details', y)}
      >
        <DetailsFields
          values={values}
          onChange={onChange}
          titleError={errorText('title')}
          descriptionError={errorText('description')}
        />
      </FormSection>

      <FormSection
        icon="options-outline"
        heading={t('publish.classificationHeading')}
        onLayoutY={(y) => onSectionLayout('classification', y)}
      >
        <ClassificationFields
          values={values}
          onChange={onChange}
          categoryError={errorText('category')}
          areaError={errorText('area')}
        />
      </FormSection>

      <FormSection
        icon="pricetag-outline"
        heading={t('publish.priceLabel')}
        onLayoutY={(y) => onSectionLayout('price', y)}
      >
        <PriceFields values={values} onChange={onChange} priceError={errorText('price')} />
      </FormSection>

      <FormError message={message} />
      <ThemedButton
        title={props.submitLabel}
        onPress={props.onSubmit}
        disabled={props.submitting}
        fullWidth
      />
    </FormScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.four, gap: spacing.three, paddingBottom: spacing.six },
});
