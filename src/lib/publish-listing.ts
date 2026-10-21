import type { SupabaseClient } from '@supabase/supabase-js';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import { makeThumbnail, thumbPathFor } from '@/lib/listing-photos';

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
  /** Uploads a small copy of the photo at `uri` for cards. */
  uploadThumbnail: (thumbPath: string, uri: string) => Promise<void>;
  /**
   * Replaces the listing's image rows; the array order is the sort order (0 = cover).
   * `thumbs` maps a storage path to its thumbnail, when it has one.
   */
  setImages: (
    listingId: string,
    storagePaths: string[],
    thumbs: Readonly<Record<string, string>>,
  ) => Promise<void>;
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
  /** Thumbnail of each uploaded storage path; photos without one are left out. */
  thumbs: Readonly<Record<string, string>>;
};

export const emptyResume: PublishResume = { listingId: null, uploaded: {}, thumbs: {} };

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
  const thumbs: Record<string, string> = { ...resume.thumbs };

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
      // Best effort: without a thumbnail, cards show the full photo.
      const thumbPath = thumbPathFor(path);
      try {
        await api.uploadThumbnail(thumbPath, uri);
        thumbs[path] = thumbPath;
      } catch {
        // Kept without a thumbnail.
      }
      done += 1;
      onProgress({ step: 'photos', done, total });
    }
    const kept = input.images.map((uri) => uploaded[uri]);
    await api.setImages(listingId, kept, thumbs);
    // Files of photos removed since (a failed attempt, or the original photos
    // when editing), with their thumbnails. Best effort: an orphan file is
    // harmless, a failed publish is not.
    const removed = Object.values(uploaded)
      .filter((path) => !kept.includes(path))
      .flatMap((path) => (thumbs[path] ? [path, thumbs[path]] : [path]));
    if (removed.length > 0) await api.removeFiles(removed).catch(() => {});

    if (activate) {
      onProgress({ step: 'activating' });
      await api.activate(listingId);
    }
    return { ok: true, listingId };
  } catch (error) {
    return { ok: false, resume: { listingId, uploaded, thumbs }, error };
  }
}

/**
 * Bytes of a local photo. On native, `fetch` cannot read the file:// uris the
 * image manipulator writes (it answers "File not found", which used to be
 * uploaded as the photo), so the file is read directly. On the web the uri is a
 * blob: or data: url that fetch reads.
 */
export async function readLocalFile(uri: string): Promise<ArrayBuffer> {
  if (Platform.OS !== 'web') return new File(uri).arrayBuffer();
  const response = await fetch(uri);
  if (!response.ok) throw new Error(`Could not read ${uri} (${response.status})`);
  return response.arrayBuffer();
}

/**
 * Uploads the local JPEG at `uri`. The bytes go up as an ArrayBuffer: storage-js
 * sends a Blob as multipart form data typed with the Blob's own type, which is
 * empty on native (so the bucket sees text/plain and refuses it), while an
 * ArrayBuffer gets our content type.
 */
export async function uploadJpeg(
  supabase: SupabaseClient,
  storagePath: string,
  uri: string,
): Promise<void> {
  const bytes = await readLocalFile(uri);
  if (bytes.byteLength === 0) throw new Error(`Empty photo file: ${uri}`);
  const { error } = await supabase.storage
    .from(LISTING_IMAGES_BUCKET)
    .upload(storagePath, bytes, { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;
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
      await uploadJpeg(supabase, storagePath, uri);
    },
    async uploadThumbnail(thumbPath, uri) {
      await uploadJpeg(supabase, thumbPath, await makeThumbnail(uri));
    },
    async setImages(listingId, storagePaths, thumbs) {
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
          thumb_path: thumbs[storagePath] ?? null,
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
