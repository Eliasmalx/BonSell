/** Caribbean Netherlands (Bonaire, Sint Eustatius, Saba) country code. */
export const BONAIRE_COUNTRY_CODE = '599';

/** Same pattern as the `profile_contact.phone_e164` check constraint. */
const E164 = /^\+[1-9]\d{6,14}$/;

export type PhoneResult = { ok: true; e164: string | null } | { ok: false };

/**
 * Normalizes a typed phone number to E.164. Empty input means "no phone" (null).
 * Accepts "+…" and "00…" international numbers, and local Bonaire numbers
 * (7 digits, e.g. "701 1234") which get the +599 prefix. Spaces, dashes,
 * dots and parentheses are ignored.
 */
export function normalizePhone(input: string): PhoneResult {
  const trimmed = input.trim();
  if (!trimmed) return { ok: true, e164: null };
  if (/[^\d\s\-().+]/.test(trimmed)) return { ok: false };

  const compact = trimmed.replace(/[\s\-().]/g, '');
  let e164: string;
  if (compact.startsWith('+')) {
    e164 = compact;
  } else if (compact.startsWith('00')) {
    e164 = `+${compact.slice(2)}`;
  } else if (compact.length === 7) {
    e164 = `+${BONAIRE_COUNTRY_CODE}${compact}`;
  } else if (compact.startsWith(BONAIRE_COUNTRY_CODE) && compact.length === 10) {
    e164 = `+${compact}`;
  } else {
    return { ok: false };
  }
  return E164.test(e164) ? { ok: true, e164 } : { ok: false };
}

/** Shows a stored E.164 number for editing; Bonaire numbers as "+599 701 1234". */
export function formatPhoneForInput(e164: string | null | undefined): string {
  if (!e164) return '';
  const local = e164.startsWith(`+${BONAIRE_COUNTRY_CODE}`) ? e164.slice(4) : null;
  if (local && local.length === 7) {
    return `+${BONAIRE_COUNTRY_CODE} ${local.slice(0, 3)} ${local.slice(3)}`;
  }
  return e164;
}
