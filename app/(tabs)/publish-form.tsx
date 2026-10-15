import { useTranslation } from 'react-i18next';
import { Dispatch, SetStateAction } from 'react';
import { Image, Pressable, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedButton } from '@/components/themed-button';
import { ThemedSelect } from '@/components/themed-select';
import { LoadingState } from '@/components/states';
import { AreaPicker } from '@/components/area-picker';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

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
  priceCents: string;
  setPriceCents: Dispatch<SetStateAction<string>>;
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
  priceCents,
  setPriceCents,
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
  pickImages,
  removeImage,
  handleSubmit,
}: PublishFormProps) {
  const { t } = useTranslation();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {loading && <LoadingState message={t('publish.creating')} />}
      <ThemedTextInput
        label={t('publish.titleLabel')}
        placeholder={t('publish.titlePlaceholder')}
        value={title}
        onChangeText={setTitle}
        autoCapitalize="words"
        error={error === t('publish.titleRequired') ? error : null}
      />
      <ThemedTextInput
        label={t('publish.descriptionLabel')}
        placeholder={t('publish.descriptionPlaceholder')}
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={4}
      />
      <ThemedView style={styles.row}>
        <ThemedTextInput
          label={t('publish.priceLabel')}
          placeholder={t('publish.pricePlaceholder')}
          value={priceCents}
          onChangeText={setPriceCents}
          keyboardType="numeric"
          style={styles.halfInput}
        />
        <ThemedButton
          title={isNegotiable ? t('publish.negotiableYes') : t('publish.negotiableNo')}
          onPress={() => setIsNegotiable(!isNegotiable)}
          variant="outline"
          style={styles.negotiableButton}
        />
      </ThemedView>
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
      <Pressable
        onPress={() => setIsNegotiable(!isNegotiable)}
        accessibilityRole="checkbox"
        accessibilityLabel={t('publish.negotiableLabel')}
        accessibilityState={{ checked: isNegotiable }}
      >
        <ThemedText variant="muted">{t('publish.negotiableLabel')}</ThemedText>
      </Pressable>
      <ThemedText variant="label" style={styles.sectionLabel}>
        {t('publish.photosLabel')} ({images.length}/{maxImages})
      </ThemedText>
      <ThemedView style={styles.imagesGrid}>
        {images.map((uri, index) => (
          <ThemedView key={index} style={styles.imageWrapper}>
            <Image source={{ uri }} style={styles.image} resizeMode="cover" />
            <Pressable
              style={styles.removeBtn}
              onPress={() => removeImage(index)}
              accessibilityRole="button"
              accessibilityLabel={t('publish.removePhoto', { index: index + 1 })}
            >
              <Ionicons name="close-circle" size={20} color={theme.primaryContrast} />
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
          />
        )}
      </ThemedView>
      {error && <ThemedText style={[styles.error, { color: theme.danger }]}>{error}</ThemedText>}
      <ThemedButton
        title={loading ? t('common.loading') : t('publish.publish')}
        onPress={handleSubmit}
        disabled={loading}
        fullWidth
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.four, gap: Spacing.four, paddingBottom: Spacing.six },
  row: { flexDirection: 'row', gap: Spacing.two },
  halfInput: { flex: 1 },
  negotiableButton: { height: 48, justifyContent: 'center', paddingHorizontal: Spacing.three },
  label: { marginTop: Spacing.two },
  sectionLabel: { marginTop: Spacing.four, marginBottom: Spacing.two },
  imagesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  imageWrapper: {
    position: 'relative',
    width: 90,
    height: 90,
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  removeBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 12,
    padding: 4,
  },
  error: { textAlign: 'center' },
});
