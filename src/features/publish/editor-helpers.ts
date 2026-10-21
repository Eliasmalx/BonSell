import type { ListingFormValues } from '@/lib/listing-validation';
import { parsePriceToCents } from '@/lib/price';
import type { ListingFields, PublishProgress } from '@/lib/publish-listing';
import { getRateLimit, rateLimitMessage } from '@/lib/rate-limits';

export type EditorMode = 'create' | 'edit';
type Label = { key: string; values?: Record<string, number> };

/** The database fields of a validated form (category, area and price are set). */
export function toListingFields(values: ListingFormValues): ListingFields {
  return {
    category_id: parseInt(values.categoryId!, 10),
    area_id: parseInt(values.areaId!, 10),
    title: values.title.trim(),
    description: values.description.trim(),
    price_cents: parsePriceToCents(values.price)!,
    condition: values.condition,
    is_negotiable: values.isNegotiable,
  };
}

/** "Publish", "Retry" after a failed attempt, "Save changes", or the current step. */
export function submitLabel(
  mode: EditorMode,
  hasSavedListing: boolean,
  progress: PublishProgress | null,
): Label {
  if (!progress) {
    if (mode === 'edit') return { key: 'publish.saveChanges' };
    return { key: hasSavedListing ? 'publish.retry' : 'publish.publish' };
  }
  if (progress.step === 'photos' && progress.total > 0) {
    return {
      key: 'publish.progress.photos',
      values: { done: progress.done, total: progress.total },
    };
  }
  if (progress.step === 'activating') return { key: 'publish.progress.activating' };
  return { key: mode === 'edit' ? 'publish.saving' : 'publish.creating' };
}

/** Why saving failed: a rate limit, or the generic create/save error. */
export function saveErrorMessage(error: unknown, mode: EditorMode): Label {
  const limit = getRateLimit(error);
  if (limit) return rateLimitMessage(limit);
  return { key: mode === 'create' ? 'publish.createError' : 'publish.saveError' };
}
