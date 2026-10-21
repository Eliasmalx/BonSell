import type { SupabaseClient } from '@supabase/supabase-js';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';
import { z } from 'zod';

import { LISTING_IMAGES_BUCKET, publicImageUrl } from '@/lib/listing-images';
import { makeThumbnail } from '@/lib/listing-photos';
import type { ListingFormValues } from '@/lib/listing-validation';
import { formatCentsForInput } from '@/lib/price';
import type { PublishApi, PublishResume } from '@/lib/publish-listing';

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

const editableListingSchema = z.object({
  title: z.string(),
  description: z.string().nullable(),
  price_cents: z.number().int(),
  condition: z.string().nullable(),
  is_negotiable: z.boolean(),
  category_id: z.number(),
  area_id: z.number(),
  listing_images: z
    .array(
      z.object({
        storage_path: z.string(),
        thumb_path: z.string().nullable(),
        sort_order: z.number(),
      }),
    )
    .nullable(),
});

/** An existing listing to edit: its photos are public urls, mapped to their storage paths. */
export type ListingDraft = {
  values: ListingFormValues;
  images: string[];
  resume: PublishResume;
};

/**
 * The owner's listing as a form draft, or null when it does not exist, is not
 * theirs, or was deleted or removed by moderation (RLS refuses editing those).
 */
export async function fetchListingDraft(
  supabase: SupabaseClient,
  listingId: string,
  userId: string,
): Promise<ListingDraft | null> {
  const { data, error } = await supabase
    .from('listings')
    .select(
      'title, description, price_cents, condition, is_negotiable, category_id, area_id, listing_images (storage_path, thumb_path, sort_order)',
    )
    .eq('id', listingId)
    .eq('user_id', userId)
    .not('status', 'in', '(removed,deleted)')
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const listing = editableListingSchema.parse(data);

  // Existing photos are shown by public url; the url maps back to the stored file.
  const photos = [...(listing.listing_images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const uploaded: Record<string, string> = {};
  const thumbs: Record<string, string> = {};
  const images = photos.map((photo) => {
    const url = publicImageUrl(supabase, photo.storage_path);
    uploaded[url] = photo.storage_path;
    if (photo.thumb_path) thumbs[photo.storage_path] = photo.thumb_path;
    return url;
  });
  return {
    values: {
      title: listing.title,
      description: listing.description ?? '',
      price: formatCentsForInput(listing.price_cents),
      categoryId: String(listing.category_id),
      areaId: String(listing.area_id),
      condition: listing.condition,
      isNegotiable: listing.is_negotiable,
    },
    images,
    resume: { listingId, uploaded, thumbs },
  };
}
