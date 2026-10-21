import type { SupabaseClient } from '@supabase/supabase-js';

/** Storage bucket of the listing photos (public: listings are public). */
export const LISTING_IMAGES_BUCKET = 'listing-images';

/** Public url of a photo or thumbnail stored in the listing-images bucket. */
export function publicImageUrl(supabase: SupabaseClient, storagePath: string): string {
  return supabase.storage.from(LISTING_IMAGES_BUCKET).getPublicUrl(storagePath).data.publicUrl;
}

type ListingImageRow = { storage_path: string; sort_order: number; thumb_path?: string | null };

/**
 * Storage paths of a listing's photos in display order (cover first). Nested
 * PostgREST selects return listing_images unordered, so sort by sort_order.
 */
export function orderedImagePaths(images: readonly ListingImageRow[] | null | undefined): string[] {
  return [...(images ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((image) => image.storage_path);
}

/**
 * What a card shows: the cover's thumbnail, or the cover itself for photos
 * uploaded before thumbnails existed.
 */
export function coverImagePath(
  images: readonly ListingImageRow[] | null | undefined,
): string | undefined {
  const cover = [...(images ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0];
  return cover ? (cover.thumb_path ?? cover.storage_path) : undefined;
}
