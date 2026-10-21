import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard } from 'react-native';

import { useAuth } from '@/lib/auth-provider';
import { emptyListingForm } from '@/lib/listing-validation';
import { createSupabasePublishApi, type ListingDraft } from '@/features/publish/api';
import {
  saveErrorMessage,
  submitLabel,
  toListingFields,
  type EditorMode,
} from '@/features/publish/editor-helpers';
import { useListingForm } from '@/features/publish/hooks/use-listing-form';
import { MAX_IMAGES, useListingPhotos } from '@/features/publish/hooks/use-listing-photos';
import {
  emptyResume,
  publishListing,
  type PublishProgress,
  type PublishResume,
} from '@/lib/publish-listing';
import { useSupabase } from '@/lib/supabase';
import { reportError } from '@/lib/monitoring';

/**
 * State and actions of the listing form, shared by "Publish" and "Edit listing".
 * Creating publishes a hidden listing and activates it at the end; editing
 * keeps the listing's status. Both resume after a failure without duplicating.
 */
export function useListingEditor(mode: EditorMode, onSaved: (listingId: string) => void) {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { values, setValues, errors, setErrors, setField, scrollTarget, validate } =
    useListingForm();
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState<PublishProgress | null>(null);
  // What is already saved: the listing and the photos in Storage (by uri).
  const [resume, setResume] = useState<PublishResume>(emptyResume);
  const onCompressError = useCallback(() => setMessage(t('publish.imageCompressError')), [t]);
  const photos = useListingPhotos(onCompressError);
  const { images, reset: resetImages } = photos;

  /** Fills the form (editing) or empties it (after publishing). */
  const load = useCallback(
    (draft: ListingDraft | null) => {
      setValues(draft?.values ?? emptyListingForm);
      resetImages(draft?.images ?? []);
      setResume(draft?.resume ?? emptyResume);
      setErrors({});
      setMessage(null);
    },
    [resetImages, setValues, setErrors],
  );

  const submit = useCallback(async () => {
    if (!validate()) {
      setMessage(null);
      return;
    }
    if (!supabase || !user) return;

    Keyboard.dismiss();
    setSubmitting(true);
    setMessage(null);

    const result = await publishListing(
      createSupabasePublishApi(supabase),
      { userId: user.id, fields: toListingFields(values), images },
      resume,
      setProgress,
      { activate: mode === 'create' },
    );
    setSubmitting(false);
    setProgress(null);

    if (!result.ok) {
      reportError('Save listing', result.error);
      setResume(result.resume);
      const error = saveErrorMessage(result.error, mode);
      setMessage(t(error.key, error.values));
      return;
    }
    // "Publish" is a tab that stays mounted: start the next listing from scratch.
    if (mode === 'create') load(null);
    onSaved(result.listingId);
  }, [values, images, resume, user, supabase, t, mode, onSaved, load, validate]);

  const label = submitLabel(mode, Boolean(resume.listingId), progress);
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
    addingImages: photos.adding,
    onAddImages: photos.add,
    onRemoveImage: photos.remove,
    onMakeCover: photos.makeCover,
    submitting,
    submitLabel: t(label.key, label.values),
    message: formMessage,
    onSubmit: () => void submit(),
  };

  return { formProps, load, signedIn: Boolean(supabase && user) };
}
