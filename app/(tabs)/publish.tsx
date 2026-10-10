import { useTranslation } from 'react-i18next';
import { StyleSheet, Platform, Image, Pressable } from 'react-native';
import { Alert, Keyboard } from 'react-native';
import { useState, useCallback } from 'react';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedButton } from '@/components/themed-button';
import { LoadingState } from '@/components/states';
import { Spacing, Radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth-provider';
import { getSupabase } from '@/lib/supabase';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const MAX_IMAGES = 8;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const COMPRESSION_QUALITY = 0.7;
const MAX_DIMENSION = 1600;

const categoryOptions = [
  { id: 1, label: 'Housing', slug: 'housing' },
  { id: 2, label: 'Vehicles', slug: 'vehicles' },
  { id: 3, label: 'Boats & Diving', slug: 'boats-diving' },
  { id: 4, label: 'Jobs', slug: 'jobs' },
  { id: 5, label: 'Services', slug: 'services' },
  { id: 6, label: 'Tech & Electronics', slug: 'tech-electronics' },
  { id: 7, label: 'Home & Garden', slug: 'home-garden' },
  { id: 8, label: 'Fashion, Baby & Kids', slug: 'fashion-baby-kids' },
  { id: 9, label: 'Pets', slug: 'pets' },
  { id: 10, label: 'Flea Market & Free', slug: 'flea-market-free' },
  { id: 11, label: 'Events & Community', slug: 'events-community' },
];

const areaOptions = [
  { id: 1, label: 'Kralendijk' },
  { id: 2, label: 'Rincon' },
  { id: 3, label: 'Playa' },
  { id: 4, label: 'Hato' },
  { id: 5, label: 'Antriol' },
  { id: 6, label: 'Nikiboko' },
  { id: 7, label: 'Sorobon' },
  { id: 8, label: 'Belnem' },
];

export default function PublishScreen() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const supabase = getSupabase();

  const [images, setImages] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priceCents, setPriceCents] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [areaId, setAreaId] = useState<string | null>(null);
  const [condition, setCondition] = useState<string | null>(null);
  const [isNegotiable, setIsNegotiable] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const conditionOptions = [
    { value: 'new', label: 'New' },
    { value: 'like_new', label: 'Like New' },
    { value: 'good', label: 'Good' },
    { value: 'fair', label: 'Fair' },
    { value: 'poor', label: 'Poor' },
  ];

  const pickImages = useCallback(async () => {
    if (images.length >= MAX_IMAGES) {
      Alert.alert(t('publish.maxImagesTitle'), t('publish.maxImagesMessage', { max: MAX_IMAGES }));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_IMAGES - images.length,
      quality: 1, // We'll compress ourselves
    });

    if (!result.canceled && result.assets) {
      const newImages = result.assets
        .filter((asset) => asset.type === 'image')
        .map((asset) => asset.uri);

      // Compress each image
      setUploading(true);
      try {
        const compressed = await Promise.all(
          newImages.map(async (uri) => {
            const compressed = await ImageManipulator.manipulateAsync(
              uri,
              [{ resize: { width: MAX_DIMENSION } }],
              { compress: COMPRESSION_QUALITY, format: ImageManipulator.SaveFormat.JPEG }
            );
            return compressed.uri;
          })
        );
        setImages((prev) => [...prev, ...compressed]);
      } catch (err) {
        Alert.alert(t('common.error'), t('publish.imageCompressError'));
      } finally {
        setUploading(false);
      }
    }
  }, [images.length]);

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = useCallback(async () => {
    if (!title.trim()) {
      setError(t('publish.titleRequired'));
      return;
    }
    if (!categoryId) {
      setError(t('publish.categoryRequired'));
      return;
    }
    if (!areaId) {
      setError(t('publish.areaRequired'));
      return;
    }
    if (!priceCents || parseInt(priceCents, 10) < 0) {
      setError(t('publish.priceRequired'));
      return;
    }
    if (!user) {
      Alert.alert(t('auth.required'), t('auth.loginRequired'));
      router.replace('/(auth)/signin' as any);
      return;
    }

    Keyboard.dismiss();
    setLoading(true);
    setError(null);

    try {
      // 1. Create listing first
      const { data: listing, error: listingError } = await supabase
        .from('listings')
        .insert({
          user_id: user.id,
          category_id: parseInt(categoryId, 10),
          area_id: parseInt(areaId, 10),
          title: title.trim(),
          description: description.trim(),
          price_cents: parseInt(priceCents, 10),
          condition,
          is_negotiable: isNegotiable,
          status: 'active',
        })
        .select('id')
        .single();

      if (listingError) throw listingError;

      // 2. Upload images to storage
      if (images.length > 0) {
        const uploads = images.map(async (uri, index) => {
          const ext = uri.split('.').pop() || 'jpg';
          const fileName = `${user.id}/${listing.id}/${Date.now()}_${index}.${ext}`;
          
          const response = await fetch(uri);
          const blob = await response.blob();

          const { error: uploadError } = await supabase.storage
            .from('listing-images')
            .upload(fileName, blob, {
              contentType: `image/${ext === 'png' ? 'png' : 'jpeg'}`,
              upsert: false,
            });

            if (uploadError) throw uploadError;

            // Insert into listing_images table
            const { error: imgError } = await supabase
              .from('listing_images')
              .insert({
                listing_id: listing.id,
                storage_path: fileName,
                sort_order: index,
              });
            if (imgError) throw imgError;
        });

        await Promise.all(uploads);
      }

      router.replace('/(tabs)');
      Alert.alert(t('common.success'), t('publish.created'));
    } catch (err) {
      console.error('Publish error:', err);
      setError(t('publish.createError'));
    } finally {
      setLoading(false);
    }
  }, [title, description, priceCents, categoryId, areaId, condition, isNegotiable, images, user]);

  return (
    <Screen title={t('publish.title')}>
      <ThemedView style={styles.container}>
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
        <select
          value={categoryId || ''}
          onChange={(e) => setCategoryId(e.target.value)}
          style={styles.select}
        >
          <option value="">{t('publish.categoryPlaceholder')}</option>
          {categoryOptions.map((c) => (
            <option key={c.id} value={String(c.id)}>{c.label}</option>
          ))}
        </select>

        <ThemedText variant="label" style={styles.label}>
          {t('publish.areaLabel')}
        </ThemedText>
        <select
          value={areaId || ''}
          onChange={(e) => setAreaId(e.target.value)}
          style={styles.select}
        >
          <option value="">{t('publish.areaPlaceholder')}</option>
          {areaOptions.map((a) => (
            <option key={a.id} value={String(a.id)}>{a.label}</option>
          ))}
        </select>

        <ThemedText variant="label" style={styles.label}>
          {t('publish.conditionLabel')}
        </ThemedText>
        <select
          value={condition || ''}
          onChange={(e) => setCondition(e.target.value)}
          style={styles.select}
        >
          <option value="">{t('publish.conditionPlaceholder')}</option>
          {conditionOptions.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>

        <ThemedView style={styles.checkboxRow}>
          <input
            type="checkbox"
            checked={isNegotiable}
            onChange={(e) => setIsNegotiable(e.target.checked)}
            style={styles.checkbox}
          />
          <ThemedText variant="muted">{t('publish.negotiableLabel')}</ThemedText>
        </ThemedView>

        <ThemedText variant="label" style={styles.sectionLabel}>
          {t('publish.photosLabel')} ({images.length}/{MAX_IMAGES})
        </ThemedText>

        <ThemedView style={styles.imagesGrid}>
          {images.map((uri, index) => (
            <ThemedView key={index} style={styles.imageWrapper}>
              <Image
                source={{ uri }}
                style={styles.image}
                resizeMode="cover"
              />
              <Pressable style={styles.removeBtn} onPress={() => removeImage(index)}>
                <Ionicons name="close-circle" size={20} color="#fff" />
              </Pressable>
            </ThemedView>
          ))}
          {images.length < MAX_IMAGES && (
            <ThemedButton
              title={uploading ? t('common.loading') : t('publish.addPhotos')}
              onPress={pickImages}
              disabled={uploading || images.length >= MAX_IMAGES}
              variant="outline"
              fullWidth
            />
          )}
        </ThemedView>

        {error && <ThemedText style={styles.error}>{error}</ThemedText>}

        <ThemedButton
          title={loading ? t('common.loading') : t('publish.publish')}
          onPress={handleSubmit}
          disabled={loading}
          fullWidth
        />
      </ThemedView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  halfInput: {
    flex: 1,
  },
  negotiableButton: {
    height: 48,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  label: {
    marginTop: Spacing.two,
  },
  sectionLabel: {
    marginTop: Spacing.four,
    marginBottom: Spacing.two,
  },
  select: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    borderWidth: 1,
    borderRadius: 8,
    backgroundColor: '#fff',
    color: '#000',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  checkbox: {
    width: 20,
    height: 20,
  },
  imagesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  imageWrapper: {
    position: 'relative',
    width: 90,
    height: 90,
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  removeBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 12,
    padding: 4,
  },
  error: {
    textAlign: 'center',
    color: 'red',
    marginTop: Spacing.two,
  },
});