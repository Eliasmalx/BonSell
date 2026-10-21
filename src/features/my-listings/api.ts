import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

import type { OwnListingRow } from '@/lib/my-listings';

const ownListingRowSchema = z.object({
  id: z.string(),
  title: z.string(),
  price_cents: z.number().int(),
  status: z.string(),
  created_at: z.string(),
  listing_images: z
    .array(
      z.object({
        storage_path: z.string(),
        thumb_path: z.string().nullable(),
        sort_order: z.number(),
      }),
    )
    .nullable(),
}) satisfies z.ZodType<OwnListingRow>;

/** The owner's listings, newest first, without deleted ones or those removed by moderation. */
export async function fetchOwnListingRows(
  supabase: SupabaseClient,
  userId: string,
): Promise<OwnListingRow[]> {
  const { data, error } = await supabase
    .from('listings')
    .select(
      'id, title, price_cents, status, created_at, listing_images (storage_path, thumb_path, sort_order)',
    )
    .eq('user_id', userId)
    .not('status', 'in', '(removed,deleted)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return z.array(ownListingRowSchema).parse(data ?? []);
}
