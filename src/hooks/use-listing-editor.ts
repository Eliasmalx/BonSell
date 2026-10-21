import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard } from 'react-native';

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
import { reportError } from '@/lib/monitoring';

export const MAX_IMAGES = 8;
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

/** An existing listing to edit: its photos are public urls, mapped to their storage paths. */
export type ListingDraft = {
  values: ListingFormValues;
  images: string[];
  resume: PublishResume;
};

type Mode = 'create' | 'edit';

/**
 * State and actions of the listing form, shared by "Publish" and "Edit listing".
 * Creating publishes a hidden listing and activates it at the end; editing
 * keeps the listing's status. Both resume after a failure without duplicating.
 */
export function useListingEditor(mode: Mode, onSaved: (listingId: string) => void) {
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
  // What is already saved: the listing and the photos in Storage (by uri).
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

  /** Fills the form (editing) or empties it (after publishing). */
  const load = useCallback((draft: ListingDraft | null) => {
    setValues(draft?.values ?? emptyListingForm);
    setImages(draft?.images ?? []);
    setResume(draft?.resume ?? emptyResume);
    setErrors({});
    setMessage(null);
  }, []);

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
      { activate: mode === 'create' },
    );
    setSubmitting(false);
    setProgress(null);

    if (!result.ok) {
      reportError('Save listing', result.error);
      setResume(result.resume);
      const limit = getRateLimit(result.error);
      if (limit) {
        const { key, values: limitValues } = rateLimitMessage(limit);
        setMessage(t(key, limitValues));
      } else {
        setMessage(mode === 'create' ? t('publish.createError') : t('publish.saveError'));
      }
      return;
    }
    // "Publish" is a tab that stays mounted: start the next listing from scratch.
    if (mode === 'create') load(null);
    onSaved(result.listingId);
  }, [values, images, resume, user, supabase, t, mode, onSaved, load]);

  const idleLabel =
    mode === 'edit'
      ? t('publish.saveChanges')
      : resume.listingId
        ? t('publish.retry')
        : t('publish.publish');
  const submitLabel = !progress
    ? idleLabel
    : progress.step === 'photos' && progress.total > 0
      ? t('publish.progress.photos', { done: progress.done, total: progress.total })
      : progress.step === 'activating'
        ? t('publish.progress.activating')
        : mode === 'edit'
          ? t('publish.saving')
          : t('publish.creating');
  // The summary goes away once every highlighted field is fixed.
  const formMessage = message ?? (Object.keys(errors).length > 0 ? t('publish.fixErrors') : null);

  /** Props for <PublishForm />. */
  const formProps = {
    values,
    onChange: setField,
    errors,
    scrollTarget,
    maxImages: MAX_IMAGES,
    images,
    addingImages,
    onAddImages: () => void addImages(),
    onRemoveImage: removeImage,
    onMakeCover: makeCover,
    submitting,
    submitLabel,
    message: formMessage,
    onSubmit: () => void submit(),
  };

  return { formProps, load, signedIn: Boolean(supabase && user) };
}
