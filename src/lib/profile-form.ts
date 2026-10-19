import type { SupabaseClient } from '@supabase/supabase-js';

import { normalizePhone } from '@/lib/phone';

/** profiles.display_name allows 1–50 characters. */
export const DISPLAY_NAME_MAX = 50;
/** The app keeps bios shorter than the database limit (500). */
export const BIO_MAX = 300;

export type ProfileFormValues = {
  displayName: string;
  /** Area id as a string (chip value), or null. */
  areaId: string | null;
  bio: string;
  /** As typed; normalized to E.164 on save. */
  phone: string;
  phoneRevealed: boolean;
};

export const emptyProfileForm: ProfileFormValues = {
  displayName: '',
  areaId: null,
  bio: '',
  phone: '',
  phoneRevealed: false,
};

export type ProfileFormField = 'displayName' | 'bio' | 'phone';
/** i18n keys per field. */
export type ProfileFormErrors = Partial<Record<ProfileFormField, string>>;

export type ValidatedProfile =
  { ok: true; phoneE164: string | null } | { ok: false; errors: ProfileFormErrors };

export function validateProfileForm(values: ProfileFormValues): ValidatedProfile {
  const errors: ProfileFormErrors = {};
  if (!values.displayName.trim()) errors.displayName = 'profile.displayNameRequired';
  if (values.bio.trim().length > BIO_MAX) errors.bio = 'profile.bioTooLong';
  const phone = normalizePhone(values.phone);
  if (!phone.ok) errors.phone = 'profile.phoneInvalid';
  if (Object.keys(errors).length > 0 || !phone.ok) return { ok: false, errors };
  return { ok: true, phoneE164: phone.e164 };
}

/**
 * Saves the public profile and the private contact row. Without a phone number
 * there is nothing to reveal, so `phone_revealed` is turned off with it.
 */
export async function saveProfile(
  supabase: SupabaseClient,
  userId: string,
  values: ProfileFormValues,
  phoneE164: string | null,
  extraProfileFields: Record<string, unknown> = {},
): Promise<void> {
  const { error: profileError } = await supabase
    .from('profiles')
    .update({
      display_name: values.displayName.trim(),
      bio: values.bio.trim() || null,
      ...(values.areaId ? { area_id: parseInt(values.areaId, 10) } : {}),
      ...extraProfileFields,
    })
    .eq('id', userId);
  if (profileError) throw profileError;

  const { error: contactError } = await supabase.from('profile_contact').upsert({
    user_id: userId,
    phone_e164: phoneE164,
    phone_revealed: phoneE164 ? values.phoneRevealed : false,
  });
  if (contactError) throw contactError;
}
