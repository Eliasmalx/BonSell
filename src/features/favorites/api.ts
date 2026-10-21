import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

import { FAVORITE_LISTING_SELECT, type FavoriteRow } from '@/lib/favorites';
import { listingCardRowSchema } from '@/lib/listing-cards';

// RLS hides other users' inactive listings, so the joined listing can be null.
const favoriteRowSchema = z.object({
  listing_id: z.string(),
  listings: listingCardRowSchema.extend({ status: z.string() }).nullable(),
}) satisfies z.ZodType<FavoriteRow>;

/** The user's saved listings, most recently saved first, validated. */
export async function fetchFavoriteRows(
  supabase: SupabaseClient,
  userId: string,
): Promise<FavoriteRow[]> {
  const { data, error } = await supabase
    .from('favorites')
    .select(FAVORITE_LISTING_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return z.array(favoriteRowSchema).parse(data ?? []);
}
