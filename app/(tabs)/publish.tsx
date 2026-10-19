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
  emptyListingForm,
  firstErrorField,
  validateListingForm,
  type ListingFormErrors,
  type ListingFormField,
  type ListingFormValues,
} from '@/lib/listing-validation';
import { parsePriceToCents } from '@/lib/price';
import {
  createSupabasePublishApi,
  emptyResume,
  publishListing,
  type PublishProgress,
  type PublishResume,
} from '@/lib/publish-listing';
import { getRateLimit, rateLimitMessage } from '@/lib/rate-limits';
import { useSupabase } from '@/lib/supabase';

const MAX_IMAGES = 8;
const COMPRESSION_QUALITY = 0.7;
const MAX_DIMENSION = 1600;

/** The error each form value can have, cleared as soon as it is edited. */
const VALUE_FIELD: Partial<Record<keyof ListingFormValues, ListingFormField>> = {
  title: 'title',
  description: 'description',
  categoryId: 'category',
  areaId: 'area',
  price: 'price',
};

export default function PublishScreen() {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const { user } = useAuth();
  const [values, setValues] = useState<ListingFormValues>(emptyListingForm);
  const [images, setImages] = useState<string[]>([]);
  const [addingImages, setAddingImages] = useState(false);
  const [errors, setErrors] = useState<ListingFormErrors>({});
  const [scrollTarget, setScrollTarget] = useState<{
    field: ListingFormField;
    attempt: number;
  } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState<PublishProgress | null>(null);
  // What a failed attempt already saved, so "Retry" continues instead of duplicating.
  const [resume, setResume] = useState<PublishResume>(emptyResume);

  const setField = useCallback(
    <K extends keyof ListingFormValues>(field: K, value: ListingFormValues[K]) => {
      setValues((prev) => ({ ...prev, [field]: value }));
      const errorField = VALUE_FIELD[field];
      if (errorField) {
        setErrors((prev) => {
          if (!prev[errorField]) return prev;
          const next = { ...prev };
          delete next[errorField];
          return next;
        });
      }
    },
    [],
  );

  const addImages = useCallback(async () => {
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

    setAddingImages(true);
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
      setMessage(null);
    } catch {
      setMessage(t('publish.imageCompressError'));
    } finally {
      setAddingImages(false);
    }
  }, [images.length, t]);

  const removeImage = useCallback((uri: string) => {
    setImages((prev) => prev.filter((image) => image !== uri));
  }, []);

  const makeCover = useCallback((uri: string) => {
    setImages((prev) => [uri, ...prev.filter((image) => image !== uri)]);
  }, []);

  const submit = useCallback(async () => {
    const nextErrors = validateListingForm(values, parsePriceToCents);
    setErrors(nextErrors);
    const firstError = firstErrorField(nextErrors);
    if (firstError) {
      setMessage(null);
      setScrollTarget((prev) => ({ field: firstError, attempt: (prev?.attempt ?? 0) + 1 }));
      return;
    }
    if (!supabase || !user) return;

    Keyboard.dismiss();
    setSubmitting(true);
    setMessage(null);

    const result = await publishListing(
      createSupabasePublishApi(supabase),
      {
        userId: user.id,
        fields: {
          category_id: parseInt(values.categoryId!, 10),
          area_id: parseInt(values.areaId!, 10),
          title: values.title.trim(),
          description: values.description.trim(),
          price_cents: parsePriceToCents(values.price)!,
          condition: values.condition,
          is_negotiable: values.isNegotiable,
        },
        images,
      },
      resume,
      setProgress,
    );
    setSubmitting(false);
    setProgress(null);

    if (!result.ok) {
      console.error('Publish error:', result.error);
      setResume(result.resume);
      const limit = getRateLimit(result.error);
      if (limit) {
        const { key, values: limitValues } = rateLimitMessage(limit);
        setMessage(t(key, limitValues));
      } else {
        setMessage(t('publish.createError'));
      }
      return;
    }
    setValues(emptyListingForm);
    setImages([]);
    setErrors({});
    setResume(emptyResume);
    router.push({ pathname: '/listing/[id]', params: { id: result.listingId, published: '1' } });
  }, [values, images, resume, user, supabase, t]);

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
  // The summary goes away once every highlighted field is fixed.
  const formMessage = message ?? (Object.keys(errors).length > 0 ? t('publish.fixErrors') : null);

  return (
    <Screen title={t('publish.title')}>
      <PublishForm
        values={values}
        onChange={setField}
        errors={errors}
        scrollTarget={scrollTarget}
        maxImages={MAX_IMAGES}
        images={images}
        addingImages={addingImages}
        onAddImages={() => void addImages()}
        onRemoveImage={removeImage}
        onMakeCover={makeCover}
        submitting={submitting}
        submitLabel={submitLabel}
        message={formMessage}
        onSubmit={() => void submit()}
      />
    </Screen>
  );
}
