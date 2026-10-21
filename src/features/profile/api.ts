import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

import { formatPhoneForInput } from '@/lib/phone';
import type { ProfileFormValues } from '@/lib/profile-form';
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

const profileFormSchema = z.object({
  display_name: z.string().nullable(),
  area_id: z.number().nullable(),
  bio: z.string().nullable(),
});

/** The stored profile and contact as form values (for "Edit profile"). */
export async function fetchProfileForm(
  supabase: SupabaseClient,
  userId: string,
): Promise<ProfileFormValues> {
  const [profileRes, contactRes] = await Promise.all([
    supabase.from('profiles').select('display_name, area_id, bio').eq('id', userId).single(),
    supabase
      .from('profile_contact')
      .select('phone_e164, phone_revealed')
      .eq('user_id', userId)
      .maybeSingle(),
  ]);
  if (profileRes.error) throw profileRes.error;
  if (contactRes.error) throw contactRes.error;
  const profile = profileFormSchema.parse(profileRes.data);
  const contact = contactSchema.parse(contactRes.data);
  return {
    displayName: profile.display_name ?? '',
    areaId: profile.area_id ? String(profile.area_id) : null,
    bio: profile.bio ?? '',
    phone: formatPhoneForInput(contact?.phone_e164),
    phoneRevealed: Boolean(contact?.phone_revealed),
  };
}

/** Marks onboarding as done without saving a profile ("Skip"). */
export async function markOnboarded(supabase: SupabaseClient, userId: string): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ onboarded_at: new Date().toISOString() })
    .eq('id', userId);
  if (error) throw error;
}
