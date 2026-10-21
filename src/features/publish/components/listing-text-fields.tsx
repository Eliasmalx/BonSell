import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { ThemedCheckbox } from '@/components/themed-checkbox';
import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import {
  LISTING_DESCRIPTION_MAX,
  LISTING_TITLE_MAX,
  type ListingFormValues,
} from '@/lib/listing-validation';
import { nextPriceInput } from '@/lib/price';

type FieldsProps = {
  values: ListingFormValues;
  onChange: <K extends keyof ListingFormValues>(field: K, value: ListingFormValues[K]) => void;
};

/** Title and description, with character counts. */
export function DetailsFields({
  values,
  onChange,
  titleError,
  descriptionError,
}: FieldsProps & { titleError: string | null; descriptionError: string | null }) {
  const { t } = useTranslation();
  return (
    <>
      <ThemedTextInput
        label={t('publish.titleLabel')}
        placeholder={t('publish.titlePlaceholder')}
        value={values.title}
        onChangeText={(text) => onChange('title', text)}
        autoCapitalize="sentences"
        maxLength={LISTING_TITLE_MAX}
        showCharacterCount
        error={titleError}
      />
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
        error={descriptionError}
      />
    </>
  );
}

/** Price in dollars (0 = free) and whether it is negotiable. */
export function PriceFields({
  values,
  onChange,
  priceError,
}: FieldsProps & { priceError: string | null }) {
  const { t } = useTranslation();
  return (
    <>
      <ThemedTextInput
        accessibilityLabel={t('publish.priceLabel')}
        placeholder={t('publish.pricePlaceholder')}
        value={values.price}
        onChangeText={(text) => onChange('price', nextPriceInput(values.price, text))}
        keyboardType="decimal-pad"
        error={priceError}
      />
      <ThemedText variant="bodySmall">{t('publish.priceHint')}</ThemedText>
      <ThemedCheckbox
        label={t('publish.negotiableLabel')}
        checked={values.isNegotiable}
        onChange={(checked) => onChange('isNegotiable', checked)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  descriptionInput: { minHeight: 112, textAlignVertical: 'top' },
});
