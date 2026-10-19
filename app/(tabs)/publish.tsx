import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard } from 'react-native';

import { PublishForm } from '@/components/publish-form';
import { Screen } from '@/components/screen';
import { SignInRequired } from '@/components/sign-in-required';
import { useAuth } from '@/lib/auth-provider';
import {
  listingTextLimits,
  validateListingText,
  type ListingTextErrors,
} from '@/lib/listing-validation';
import { parsePriceToCents } from '@/lib/price';
import {
  createSupabasePublishApi,
  emptyResume,
  publishListing,
  type PublishProgress,
  type PublishResume,
} from '@/lib/publish-listing';
import { useSupabase } from '@/lib/supabase';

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
  const [progress, setProgress] = useState<PublishProgress | null>(null);
  // What a failed attempt already saved, so "Retry" continues instead of duplicating.
  const [resume, setResume] = useState<PublishResume>(emptyResume);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [textErrors, setTextErrors] = useState<ListingTextErrors>({});

  const pickImages = useCallback(async () => {
    const remaining = MAX_IMAGES - images.length;
    if (remaining <= 0) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 1,
    });
    if (result.canceled || !result.assets) return;

    // Some pickers (web) ignore selectionLimit.
    const picked = result.assets
      .filter((asset) => asset.type === 'image')
      .slice(0, remaining)
      .map((asset) => asset.uri);

    setUploading(true);
    try {
      // Re-encoding as JPEG also strips EXIF data such as the GPS location.
      const compressed = await Promise.all(
        picked.map(async (uri) => {
          const image = await ImageManipulator.manipulateAsync(
            uri,
            [{ resize: { width: MAX_DIMENSION } }],
            { compress: COMPRESSION_QUALITY, format: ImageManipulator.SaveFormat.JPEG },
          );
          return image.uri;
        }),
      );
      setImages((prev) => [...prev, ...compressed].slice(0, MAX_IMAGES));
      setError(null);
    } catch {
      setError(t('publish.imageCompressError'));
    } finally {
      setUploading(false);
    }
  }, [images.length, t]);

  const removeImage = useCallback((index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const resetForm = () => {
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
    setResume(emptyResume);
  };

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
    if (!supabase || !user) return;

    Keyboard.dismiss();
    setLoading(true);
    setError(null);

    const result = await publishListing(
      createSupabasePublishApi(supabase),
      {
        userId: user.id,
        fields: {
          category_id: parseInt(categoryId, 10),
          area_id: parseInt(areaId, 10),
          title: title.trim(),
          description: description.trim(),
          price_cents: priceCents,
          condition,
          is_negotiable: isNegotiable,
        },
        images,
      },
      resume,
      setProgress,
    );
    setLoading(false);
    setProgress(null);

    if (!result.ok) {
      console.error('Publish error:', result.error);
      setResume(result.resume);
      setError(t('publish.createError'));
      return;
    }
    resetForm();
    router.push({ pathname: '/listing/[id]', params: { id: result.listingId, published: '1' } });
  }, [
    title,
    description,
    price,
    categoryId,
    areaId,
    condition,
    isNegotiable,
    images,
    resume,
    user,
    supabase,
    t,
  ]);

  if (!supabase || !user) {
    return <SignInRequired title={t('publish.title')} description={t('auth.signInToPublish')} />;
  }

  const submitLabel = !progress
    ? resume.listingId
      ? t('publish.retry')
      : t('publish.publish')
    : progress.step === 'photos' && progress.total > 0
      ? t('publish.progress.photos', { done: progress.done, total: progress.total })
      : progress.step === 'activating'
        ? t('publish.progress.activating')
        : t('publish.creating');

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
        submitLabel={submitLabel}
        error={error}
        titleError={textErrors.title ? t(textErrors.title, listingTextLimits) : null}
        descriptionError={
          textErrors.description ? t(textErrors.description, listingTextLimits) : null
        }
        pickImages={pickImages}
        removeImage={removeImage}
        handleSubmit={handleSubmit}
      />
    </Screen>
  );
}
