import { useTranslation } from 'react-i18next';
import { Alert, Keyboard } from 'react-native';
import { useState, useCallback } from 'react';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { router } from 'expo-router';
import { Screen } from '@/components/screen';
import { useAuth } from '@/lib/auth-provider';
import { useSupabase } from '@/lib/supabase';
import { listingTextLimits, validateListingText, type ListingTextErrors } from '@/lib/listing-validation';
import { parsePriceToCents } from '@/lib/price';
import { PublishForm } from './publish-form';

const MAX_IMAGES = 8;
const COMPRESSION_QUALITY = 0.7;
const MAX_DIMENSION = 1600;

export default function PublishScreen() {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const { user } = useAuth();
  const [images, setImages] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [areaId, setAreaId] = useState<string | null>(null);
  const [condition, setCondition] = useState<string | null>(null);
  const [isNegotiable, setIsNegotiable] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [textErrors, setTextErrors] = useState<ListingTextErrors>({});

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
            const compressedImg = await ImageManipulator.manipulateAsync(
              uri,
              [{ resize: { width: MAX_DIMENSION } }],
              { compress: COMPRESSION_QUALITY, format: ImageManipulator.SaveFormat.JPEG },
            );
            return compressedImg.uri;
          }),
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
    const nextTextErrors = validateListingText(title, description);
    setTextErrors(nextTextErrors);
    const firstTextError = nextTextErrors.title ?? nextTextErrors.description;
    if (firstTextError) {
      setError(t(firstTextError, listingTextLimits));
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
    const priceCents = parsePriceToCents(price);
    if (priceCents === null) {
      setError(t('publish.priceRequired'));
      return;
    }
    if (!supabase || !user) {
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
          description: description.trim() || '',
          price_cents: priceCents,
          condition,
          is_negotiable: isNegotiable,
          status: 'active',
        })
        .select('id')
        .single();

      if (listingError) throw listingError;

      if (images.length > 0) {
        const uploads = images.map(async (uri, index) => {
          const ext = (uri.split('.').pop() || 'jpg').toLowerCase();
          const safeExt = ext === 'png' ? 'png' : 'jpg';
          const fileName = `${user.id}/${listing.id}/${Date.now()}_${index}.${safeExt}`;
          const response = await fetch(uri);
          const blob = await response.blob();
          const { error: uploadError } = await supabase.storage
            .from('listing-images')
            .upload(fileName, blob, {
              contentType: safeExt === 'png' ? 'image/png' : 'image/jpeg',
              upsert: false,
            });
          if (uploadError) throw uploadError;
          const { error: imgError } = await supabase.from('listing_images').insert({
            listing_id: listing.id,
            storage_path: fileName,
            sort_order: index,
          });
          if (imgError) throw imgError;
        });
        await Promise.all(uploads);
      }

      setImages([]);
      setTitle('');
      setDescription('');
      setPrice('');
      setCategoryId(null);
      setAreaId(null);
      setCondition(null);
      setIsNegotiable(false);
      setError(null);
      setTextErrors({});

      router.replace('/(tabs)');
      Alert.alert(t('common.success'), t('publish.created'));
    } catch (err) {
      console.error('Publish error:', err);
      setError(t('publish.createError'));
    } finally {
      setLoading(false);
    }
  }, [
    title,
    description,
    price,
    categoryId,
    areaId,
    condition,
    isNegotiable,
    images,
    user,
    supabase,
    t,
  ]);

  if (!supabase) {
    return null;
  }

  return (
    <Screen title={t('publish.title')}>
      <PublishForm
        maxImages={MAX_IMAGES}
        images={images}
        title={title}
        setTitle={setTitle}
        description={description}
        setDescription={setDescription}
        price={price}
        setPrice={setPrice}
        categoryId={categoryId}
        setCategoryId={setCategoryId}
        areaId={areaId}
        setAreaId={setAreaId}
        condition={condition}
        setCondition={setCondition}
        isNegotiable={isNegotiable}
        setIsNegotiable={setIsNegotiable}
        loading={loading}
        uploading={uploading}
        error={error}
        titleError={textErrors.title ? t(textErrors.title, listingTextLimits) : null}
        descriptionError={textErrors.description ? t(textErrors.description, listingTextLimits) : null}
        pickImages={pickImages}
        removeImage={removeImage}
        handleSubmit={handleSubmit}
      />
    </Screen>
  );
}
