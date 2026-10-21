import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

import { PUBLIC_PROFILE_FIELDS } from '@/lib/public-profile';

export const LISTING_STATUSES = [
  'active',
  'paused',
  'sold',
  'expired',
  'removed',
  'deleted',
] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];
/** Statuses an owner can switch their listing to from this screen. */
export type OwnerStatusChange = 'active' | 'paused' | 'sold';

const slugJoin = z.object({ slug: z.string() }).nullable();

const publicProfileSchema = z.object({
  id: z.string(),
  display_name: z.string().nullable(),
  avatar_url: z.string().nullable().optional(),
  area_id: z.number().nullable().optional(),
  areas: slugJoin.optional(),
  created_at: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  // PostgREST returns numeric columns as strings.
  rating_avg: z.union([z.number(), z.string()]).nullable().optional(),
  rating_count: z.number().nullable().optional(),
});

/** The listing as this screen reads it; validated so a schema change fails loudly. */
export const listingDetailSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  price_cents: z.number().int(),
  status: z.enum(LISTING_STATUSES),
  condition: z.string().nullable(),
  is_negotiable: z.boolean(),
  views_count: z.number().nullable(),
  created_at: z.string(),
  categories: slugJoin,
  areas: slugJoin,
  profiles: publicProfileSchema.nullable(),
});

export type ListingDetail = z.infer<typeof listingDetailSchema>;

export type ListingDetailData = {
  listing: ListingDetail;
  /** Storage paths of the photos, cover first. */
  imagePaths: string[];
};

const LISTING_COLUMNS = `
  id, user_id, title, description, price_cents, status, condition, is_negotiable,
  views_count, created_at,
  categories (slug),
  areas (slug),
  profiles!listings_user_id_fkey (${PUBLIC_PROFILE_FIELDS})
`;

/**
 * The listing and its photos, or null when it does not exist or is not visible
 * to the viewer (RLS shows others only active listings). Throws on a network
 * error or when the response does not match the schema.
 */
export async function fetchListingDetail(
  supabase: SupabaseClient,
  id: string,
): Promise<ListingDetailData | null> {
  const { data, error } = await supabase
    .from('listings')
    .select(LISTING_COLUMNS)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const listing = listingDetailSchema.parse(data);

  const { data: images, error: imagesError } = await supabase
    .from('listing_images')
    .select('storage_path, sort_order')
    .eq('listing_id', id)
    .order('sort_order', { ascending: true });
  if (imagesError) throw imagesError;

  const imagePaths = z
    .array(z.object({ storage_path: z.string() }))
    .parse(images ?? [])
    .map((image) => image.storage_path);
  return { listing, imagePaths };
}

/** Changes the owner's listing status (RLS: owner only, never to removed). */
export async function updateListingStatus(
  supabase: SupabaseClient,
  { id, userId, status }: { id: string; userId: string; status: OwnerStatusChange },
): Promise<void> {
  const { error } = await supabase
    .from('listings')
    .update({ status })
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw error;
}
