import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

import {
  PUBLIC_PROFILE_FIELDS,
  publicProfileSchema,
  type PublicProfile,
} from '@/lib/public-profile';

const contactSchema = z
  .object({ phone_revealed: z.boolean(), phone_e164: z.string().nullable() })
  .nullable();

export type OwnProfile = {
  profile: PublicProfile | null;
  /** Null when the count could not be loaded (the row then shows no value). */
  activeCount: number | null;
  phoneRevealed: boolean;
  hasPhone: boolean;
};

/** The signed-in user's public profile, active listing count and phone settings. */
export async function fetchOwnProfile(
  supabase: SupabaseClient,
  userId: string,
): Promise<OwnProfile> {
  const [profileRes, listingsRes, contactRes] = await Promise.all([
    supabase.from('profiles').select(PUBLIC_PROFILE_FIELDS).eq('id', userId).maybeSingle(),
    supabase
      .from('listings')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('status', 'active'),
    // Private: RLS returns only the user's own row.
    supabase
      .from('profile_contact')
      .select('phone_revealed, phone_e164')
      .eq('user_id', userId)
      .maybeSingle(),
  ]);
  if (profileRes.error) throw profileRes.error;

  const contact = contactRes.error ? null : contactSchema.parse(contactRes.data);
  return {
    profile: profileRes.data ? publicProfileSchema.parse(profileRes.data) : null,
    activeCount: listingsRes.error ? null : (listingsRes.count ?? 0),
    phoneRevealed: Boolean(contact?.phone_revealed),
    hasPhone: Boolean(contact?.phone_e164),
  };
}

/** Shows or hides the user's phone/WhatsApp on their listings. */
export async function setPhoneRevealed(
  supabase: SupabaseClient,
  userId: string,
  revealed: boolean,
): Promise<void> {
  const { error } = await supabase
    .from('profile_contact')
    .upsert({ user_id: userId, phone_revealed: revealed });
  if (error) throw error;
}
