import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

import { coverImagePath } from '@/lib/listing-images';
import { LISTING_IMAGES_BUCKET } from '@/lib/publish-listing';

/** Columns a listing card needs (with its joins), for `.select()`. */
export const LISTING_CARD_COLUMNS =
  'id, title, price_cents, created_at, categories (slug), areas (slug), listing_images (storage_path, thumb_path, sort_order)';

const slugJoin = z.object({ slug: z.string() }).nullable();

export const listingCardRowSchema = z.object({
  id: z.string(),
  title: z.string(),
  price_cents: z.number().int(),
  created_at: z.string(),
  categories: slugJoin,
  areas: slugJoin,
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

/** A listing card; `coverPath` is the cover's thumbnail when it has one. */
export type ListingCardData = {
  id: string;
  title: string;
  priceCents: number;
  createdAt: string;
  categorySlug?: string;
  areaSlug?: string;
  coverPath?: string;
};

/** Validates rows selected with LISTING_CARD_COLUMNS and turns them into cards. */
export function parseListingCards(rows: unknown): ListingCardData[] {
  return z
    .array(listingCardRowSchema)
    .parse(rows ?? [])
    .map((row) => ({
      id: row.id,
      title: row.title,
      priceCents: row.price_cents,
      createdAt: row.created_at,
      categorySlug: row.categories?.slug,
      areaSlug: row.areas?.slug,
      coverPath: coverImagePath(row.listing_images),
    }));
}

/** Adds the public url of each card's cover (null without photos). */
export function withCoverUrls<T extends { coverPath?: string }>(
  supabase: SupabaseClient,
  cards: readonly T[],
): (T & { coverUrl: string | null })[] {
  return cards.map((card) => ({
    ...card,
    coverUrl: card.coverPath
      ? supabase.storage.from(LISTING_IMAGES_BUCKET).getPublicUrl(card.coverPath).data.publicUrl
      : null,
  }));
}
