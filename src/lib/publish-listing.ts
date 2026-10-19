import type { SupabaseClient } from '@supabase/supabase-js';

export const LISTING_IMAGES_BUCKET = 'listing-images';

export type ListingFields = {
  category_id: number;
  area_id: number;
  title: string;
  description: string;
  price_cents: number;
  condition: string | null;
  is_negotiable: boolean;
};

/** The database calls a publish needs; swapped for a fake in tests. */
export type PublishApi = {
  /** Inserts the listing as `paused` (hidden) and returns its id. */
  createListing: (userId: string, fields: ListingFields) => Promise<string>;
  updateListing: (listingId: string, fields: ListingFields) => Promise<void>;
  uploadImage: (storagePath: string, uri: string) => Promise<void>;
  /** Replaces the listing's image rows; the array order is the sort order (0 = cover). */
  setImages: (listingId: string, storagePaths: string[]) => Promise<void>;
  activate: (listingId: string) => Promise<void>;
  /** Deletes photo files that no listing row points to any more. */
  removeFiles: (storagePaths: string[]) => Promise<void>;
};

/**
 * What a failed attempt already did, so a retry continues instead of starting
 * over: the hidden listing it created and the photos already in Storage,
 * keyed by local uri (photos can be removed or reordered between attempts).
 */
export type PublishResume = {
  listingId: string | null;
  uploaded: Readonly<Record<string, string>>;
};

export const emptyResume: PublishResume = { listingId: null, uploaded: {} };

export type PublishProgress =
  { step: 'listing' } | { step: 'photos'; done: number; total: number } | { step: 'activating' };

export type PublishResult =
  { ok: true; listingId: string } | { ok: false; resume: PublishResume; error: unknown };

/**
 * Publishes a listing so that it only becomes visible once it is complete:
 *   1. create it as `paused` (or update the one a failed attempt left behind),
 *   2. upload the photos that are not in Storage yet,
 *   3. write the image rows in the current order,
 *   4. switch it to `active`.
 * A failure returns the progress so far; pass it back as `resume` to retry.
 */
export async function publishListing(
  api: PublishApi,
  input: { userId: string; fields: ListingFields; images: readonly string[] },
  resume: PublishResume = emptyResume,
  onProgress: (progress: PublishProgress) => void = () => {},
  /** Editing passes false: the listing keeps its status (active, paused, sold…). */
  { activate = true }: { activate?: boolean } = {},
): Promise<PublishResult> {
  let listingId = resume.listingId;
  const uploaded: Record<string, string> = { ...resume.uploaded };

  try {
    onProgress({ step: 'listing' });
    if (listingId) {
      // The form may have changed since the failed attempt.
      await api.updateListing(listingId, input.fields);
    } else {
      listingId = await api.createListing(input.userId, input.fields);
    }

    const total = input.images.length;
    let done = input.images.filter((uri) => uploaded[uri]).length;
    onProgress({ step: 'photos', done, total });
    for (const [index, uri] of input.images.entries()) {
      if (uploaded[uri]) continue;
      const path = `${input.userId}/${listingId}/${Date.now()}_${index}.jpg`;
      await api.uploadImage(path, uri);
      uploaded[uri] = path;
      done += 1;
      onProgress({ step: 'photos', done, total });
    }
    const kept = input.images.map((uri) => uploaded[uri]);
    await api.setImages(listingId, kept);
    // Files of photos removed since (a failed attempt, or the original photos
    // when editing). Best effort: an orphan file is harmless, a failed publish is not.
    const removed = Object.values(uploaded).filter((path) => !kept.includes(path));
    if (removed.length > 0) await api.removeFiles(removed).catch(() => {});

    if (activate) {
      onProgress({ step: 'activating' });
      await api.activate(listingId);
    }
    return { ok: true, listingId };
  } catch (error) {
    return { ok: false, resume: { listingId, uploaded }, error };
  }
}

/** PublishApi backed by Supabase (RLS: the owner manages their own listing and images). */
export function createSupabasePublishApi(supabase: SupabaseClient): PublishApi {
  return {
    async createListing(userId, fields) {
      const { data, error } = await supabase
        .from('listings')
        .insert({ ...fields, user_id: userId, status: 'paused' })
        .select('id')
        .single();
      if (error) throw error;
      return String(data.id);
    },
    async updateListing(listingId, fields) {
      const { error } = await supabase.from('listings').update(fields).eq('id', listingId);
      if (error) throw error;
    },
    async uploadImage(storagePath, uri) {
      // Photos are re-encoded as JPEG before this (which also drops EXIF data).
      const blob = await (await fetch(uri)).blob();
      const { error } = await supabase.storage
        .from(LISTING_IMAGES_BUCKET)
        .upload(storagePath, blob, { contentType: 'image/jpeg', upsert: false });
      if (error) throw error;
    },
    async setImages(listingId, storagePaths) {
      // Delete first: (listing_id, sort_order) is unique and at most 8 rows are allowed.
      const { error: deleteError } = await supabase
        .from('listing_images')
        .delete()
        .eq('listing_id', listingId);
      if (deleteError) throw deleteError;
      if (storagePaths.length === 0) return;
      const { error } = await supabase.from('listing_images').insert(
        storagePaths.map((storagePath, sortOrder) => ({
          listing_id: listingId,
          storage_path: storagePath,
          sort_order: sortOrder,
        })),
      );
      if (error) throw error;
    },
    async activate(listingId) {
      const { error } = await supabase
        .from('listings')
        .update({ status: 'active' })
        .eq('id', listingId);
      if (error) throw error;
    },
    async removeFiles(storagePaths) {
      const { error } = await supabase.storage.from(LISTING_IMAGES_BUCKET).remove(storagePaths);
      if (error) throw error;
    },
  };
}
