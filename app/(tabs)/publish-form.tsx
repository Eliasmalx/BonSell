import { useTranslation } from 'react-i18next';
import { Dispatch, SetStateAction } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedButton } from '@/components/themed-button';
import { FormScrollView } from '@/components/form-scroll-view';
import { ThemedSelect } from '@/components/themed-select';
import { LoadingState } from '@/components/states';
import { AreaPicker } from '@/components/area-picker';
import { CharacterCount } from '@/components/character-count';
import { ThemedCheckbox } from '@/components/themed-checkbox';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { LISTING_DESCRIPTION_MAX, LISTING_TITLE_MAX } from '@/lib/listing-validation';
import { nextPriceInput } from '@/lib/price';

const categoryOptions = [
  { id: '1', labelKey: 'categories.housing' },
  { id: '2', labelKey: 'categories.vehicles' },
  { id: '3', labelKey: 'categories.boats-diving' },
  { id: '4', labelKey: 'categories.jobs' },
  { id: '5', labelKey: 'categories.services' },
  { id: '6', labelKey: 'categories.tech-electronics' },
  { id: '7', labelKey: 'categories.home-garden' },
  { id: '8', labelKey: 'categories.fashion-baby-kids' },
  { id: '9', labelKey: 'categories.pets' },
  { id: '10', labelKey: 'categories.flea-market-free' },
  { id: '11', labelKey: 'categories.events-community' },
];

const conditionOptions = [
  { value: 'new', labelKey: 'publish.conditions.new' },
  { value: 'like_new', labelKey: 'publish.conditions.likeNew' },
  { value: 'good', labelKey: 'publish.conditions.good' },
  { value: 'fair', labelKey: 'publish.conditions.fair' },
  { value: 'poor', labelKey: 'publish.conditions.poor' },
];

type PublishFormProps = {
  maxImages: number;
  images: string[];
  title: string;
  setTitle: Dispatch<SetStateAction<string>>;
  description: string;
  setDescription: Dispatch<SetStateAction<string>>;
  /** Price as typed, in dollars (e.g. "2" or "2,50"). */
  price: string;
  setPrice: Dispatch<SetStateAction<string>>;
  categoryId: string | null;
  setCategoryId: Dispatch<SetStateAction<string | null>>;
  areaId: string | null;
  setAreaId: Dispatch<SetStateAction<string | null>>;
  condition: string | null;
  setCondition: Dispatch<SetStateAction<string | null>>;
  isNegotiable: boolean;
  setIsNegotiable: Dispatch<SetStateAction<boolean>>;
  loading: boolean;
  uploading: boolean;
  error: string | null;
  titleError: string | null;
  descriptionError: string | null;
  pickImages: () => Promise<void>;
  removeImage: (index: number) => void;
  handleSubmit: () => Promise<void>;
};

export function PublishForm({
  maxImages,
  images,
  title,
  setTitle,
  description,
  setDescription,
  price,
  setPrice,
  categoryId,
  setCategoryId,
  areaId,
  setAreaId,
  condition,
  setCondition,
  isNegotiable,
  setIsNegotiable,
  loading,
  uploading,
  error,
  titleError,
  descriptionError,
  pickImages,
  removeImage,
  handleSubmit,
}: PublishFormProps) {
  const { t } = useTranslation();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;

  return (
    <FormScrollView contentContainerStyle={styles.container}>
      {loading && <LoadingState message={t('publish.creating')} />}
      <ThemedView style={[styles.section, { borderColor: theme.border, backgroundColor: theme.backgroundElement }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="create-outline" size={20} color={theme.primary} />
          <ThemedText variant="subtitle">{t('publish.titleLabel')}</ThemedText>
        </View>
        <ThemedTextInput
          label={t('publish.titleLabel')}
          placeholder={t('publish.titlePlaceholder')}
          value={title}
          onChangeText={setTitle}
          autoCapitalize="words"
          maxLength={LISTING_TITLE_MAX}
          error={titleError}
        />
        <CharacterCount count={title.length} max={LISTING_TITLE_MAX} />
        <ThemedTextInput
          label={t('publish.descriptionLabel')}
          placeholder={t('publish.descriptionPlaceholder')}
          value={description}
          onChangeText={setDescription}
          maxLength={LISTING_DESCRIPTION_MAX}
          multiline
          numberOfLines={4}
          style={styles.descriptionInput}
          error={descriptionError}
        />
        <CharacterCount count={description.length} max={LISTING_DESCRIPTION_MAX} />
      </ThemedView>

      <ThemedView style={[styles.section, { borderColor: theme.border, backgroundColor: theme.backgroundElement }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="pricetag-outline" size={20} color={theme.primary} />
          <ThemedText variant="subtitle">{t('publish.priceLabel')}</ThemedText>
        </View>
        <ThemedTextInput
          label={t('publish.priceLabel')}
          placeholder={t('publish.pricePlaceholder')}
          value={price}
          onChangeText={(text) => setPrice((previous) => nextPriceInput(previous, text))}
          keyboardType="decimal-pad"
          error={error === t('publish.priceRequired') ? error : null}
        />
        <ThemedCheckbox
          label={t('publish.negotiableLabel')}
          checked={isNegotiable}
          onChange={setIsNegotiable}
        />
      </ThemedView>

      <ThemedView style={[styles.section, { borderColor: theme.border, backgroundColor: theme.backgroundElement }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="options-outline" size={20} color={theme.primary} />
          <ThemedText variant="subtitle">{t('publish.categoryLabel')}</ThemedText>
        </View>
        <ThemedText variant="label" style={styles.label}>
          {t('publish.categoryLabel')}
        </ThemedText>
        <ThemedSelect
          value={categoryId}
          onChange={setCategoryId}
          accessibilityLabel={t('publish.categoryLabel')}
          options={categoryOptions.map((category) => ({
            value: category.id,
            label: t(category.labelKey),
          }))}
        />
        <ThemedText variant="label" style={styles.label}>
          {t('publish.areaLabel')}
        </ThemedText>
        <AreaPicker value={areaId} onChange={setAreaId} />
        <ThemedText variant="label" style={styles.label}>
          {t('publish.conditionLabel')}
        </ThemedText>
        <ThemedSelect
          value={condition}
          onChange={setCondition}
          accessibilityLabel={t('publish.conditionLabel')}
          options={conditionOptions.map((option) => ({
            value: option.value,
            label: t(option.labelKey),
          }))}
        />
      </ThemedView>

      <ThemedView style={[styles.section, { borderColor: theme.border, backgroundColor: theme.backgroundElement }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="images-outline" size={20} color={theme.primary} />
          <ThemedText variant="subtitle">
            {t('publish.photosLabel')} ({images.length}/{maxImages})
          </ThemedText>
        </View>
        <View style={styles.imagesGrid}>
          {images.map((uri, index) => (
            <ThemedView key={index} style={styles.imageWrapper}>
              <Image source={{ uri }} style={styles.image} resizeMode="cover" />
              <Pressable
                style={[styles.removeBtn, { backgroundColor: theme.text }]}
                onPress={() => removeImage(index)}
                accessibilityRole="button"
                accessibilityLabel={t('publish.removePhoto', { index: index + 1 })}
              >
                <Ionicons name="close" size={18} color={theme.primaryContrast} />
              </Pressable>
            </ThemedView>
          ))}
          {images.length < maxImages && (
            <ThemedButton
              title={uploading ? t('common.loading') : t('publish.addPhotos')}
              onPress={pickImages}
              disabled={uploading}
              variant="outline"
              fullWidth
              icon={<Ionicons name="camera-outline" size={20} color={theme.primary} />}
            />
          )}
        </View>
      </ThemedView>
      {error && <ThemedText style={[styles.error, { color: theme.danger }]}>{error}</ThemedText>}
      <ThemedButton
        title={loading ? t('common.loading') : t('publish.publish')}
        onPress={handleSubmit}
        disabled={loading}
        fullWidth
      />
    </FormScrollView>
  );
}

// This file is discovered by Expo Router because it lives under app/(tabs),
// but the form is rendered by publish.tsx and is not a standalone route.
export default function PublishFormRoute() {
  return null;
}

const styles = StyleSheet.create({
  container: { padding: Spacing.four, gap: Spacing.three, paddingBottom: Spacing.six },
  section: { borderWidth: 1, borderRadius: Radius.lg, padding: Spacing.three, gap: Spacing.three },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  descriptionInput: { minHeight: 112, textAlignVertical: 'top' },
  label: { marginTop: Spacing.two },
  imagesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  imageWrapper: {
    position: 'relative',
    width: 96,
    height: 96,
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  removeBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    borderRadius: 12,
    padding: 3,
  },
  error: { textAlign: 'center' },
});
