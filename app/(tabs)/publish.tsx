import { useTranslation } from 'react-i18next';
import { StyleSheet, Image, Pressable, Switch, Alert, Keyboard } from 'react-native';
import { useState, useCallback } from 'react';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedButton } from '@/components/themed-button';
import { ThemedSelect } from '@/components/themed-select';
import { AreaPicker } from '@/components/area-picker';
import { LoadingState } from '@/components/states';
import { Colors, Spacing, Radius } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/lib/auth-provider';
import { useSupabase } from '@/lib/supabase';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const MAX_IMAGES = 8;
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

const conditionOptions = [
  { value: 'new', label: 'New' },
  { value: 'like_new', label: 'Like New' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
  { value: 'poor', label: 'Poor' },
];

export default function PublishScreen() {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const { user } = useAuth();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;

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

  const pickImages = useCallback(async () => {
    if (images.length >= MAX_IMAGES) {
      Alert.alert(t('publish.maxImagesTitle'), t('publish.maxImagesMessage', { max: MAX_IMAGES }));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_IMAGES - images.length,
      quality: 1,
    });

    if (!result.canceled && result.assets) {
      const newImages = result.assets
        .filter((asset) => asset.type === 'image')
        .map((asset) => asset.uri);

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
      } catch {
        Alert.alert(t('common.error'), t('publish.imageCompressError'));
      } finally {
        setUploading(false);
      }
    }
  }, [images.length, t]);

  const removeImage = useCallback((index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!supabase) return;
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
  }, [title, description, priceCents, categoryId, areaId, condition, isNegotiable, images, user, supabase, t]);

  if (!supabase) {
    return null;
  }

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
        <ThemedSelect
          value={categoryId}
          onChange={setCategoryId}
          accessibilityLabel={t('publish.categoryLabel')}
          options={categoryOptions.map((c) => ({ value: String(c.id), label: t(`categories.${c.slug}`) }))}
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
          options={conditionOptions.map((c) => ({ value: c.value, label: t(`condition.${c.value}`) }))}
        />

        <ThemedView style={styles.checkboxRow}>
          <Switch value={isNegotiable} onValueChange={setIsNegotiable} accessibilityState={{ checked: isNegotiable }} />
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

        {error && <ThemedText variant="muted" style={[styles.error, { color: theme.danger }]}>{error}</ThemedText>}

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
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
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
  },
});