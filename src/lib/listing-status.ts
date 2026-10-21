import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Statuses an owner can set on their own listing. `deleted` is the owner's
 * soft delete; `removed` is reserved for moderation (RLS refuses it).
 */
export type OwnerStatus = 'active' | 'paused' | 'sold' | 'deleted';

/** Changes the status of the owner's listing. Throws the database error. */
export async function updateOwnListingStatus(
  supabase: SupabaseClient,
  { id, userId, status }: { id: string; userId: string; status: OwnerStatus },
): Promise<void> {
  const { error } = await supabase
    .from('listings')
    .update({ status })
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw error;
}
