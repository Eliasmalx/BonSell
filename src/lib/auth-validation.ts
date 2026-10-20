export type AuthMode = 'signIn' | 'signUp';

export type AuthValidationError =
  | 'emailRequired'
  | 'emailInvalid'
  | 'emailTooLong'
  | 'passwordRequired'
  | 'passwordShort'
  | 'passwordLong'
  | 'passwordSpaces'
  | 'passwordCharacters'
  | 'passwordMismatch';

/**
 * Matches `minimum_password_length` in supabase/config.toml. The hosted project
 * has its own setting (Authentication → Providers → Email); keep both in sync.
 */
export const MIN_PASSWORD_LENGTH = 8;
/** Supabase Auth (bcrypt) ignores everything after 72 bytes; ASCII only, so 72 characters. */
export const MAX_PASSWORD_LENGTH = 72;
/** Longest valid email address (RFC 5321 path limit). */
export const MAX_EMAIL_LENGTH = 254;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/**
 * Printable ASCII (letters, digits, symbols and inner spaces). Accents, emoji
 * and other characters are typed differently on other keyboards or devices
 * and can lock people out of their account.
 */
const PASSWORD_CHARACTERS = /^[\x20-\x7E]*$/;

export function validateEmail(email: string): AuthValidationError | null {
  const trimmed = email.trim();
  if (!trimmed) return 'emailRequired';
  if (trimmed.length > MAX_EMAIL_LENGTH) return 'emailTooLong';
  if (!EMAIL_PATTERN.test(trimmed)) return 'emailInvalid';
  return null;
}

/** Rules for a password being created or changed (not for signing in with an old one). */
export function validateNewPassword(password: string): AuthValidationError | null {
  if (!password) return 'passwordRequired';
  if (!PASSWORD_CHARACTERS.test(password)) return 'passwordCharacters';
  if (password !== password.trim()) return 'passwordSpaces';
  if (password.length < MIN_PASSWORD_LENGTH) return 'passwordShort';
  if (password.length > MAX_PASSWORD_LENGTH) return 'passwordLong';
  return null;
}

export function validatePasswordConfirmation(
  password: string,
  confirmPassword: string,
): AuthValidationError | null {
  const passwordError = validateNewPassword(password);
  if (passwordError) return passwordError;
  if (password !== confirmPassword) return 'passwordMismatch';
  return null;
}

export type CredentialsInput = {
  mode: AuthMode;
  email: string;
  password: string;
  confirmPassword?: string;
};

/**
 * Validates the sign-in / sign-up form. Returns an error key under
 * `auth.validation.*`, or null when the input is valid. Signing in only
 * requires a password: older accounts may predate the current rules.
 */
export function validateCredentials({
  mode,
  email,
  password,
  confirmPassword = '',
}: CredentialsInput): AuthValidationError | null {
  const emailError = validateEmail(email);
  if (emailError) return emailError;

  if (mode === 'signUp') return validatePasswordConfirmation(password, confirmPassword);
  return password ? null : 'passwordRequired';
}

/** Digits in the code Supabase sends by SMS. */
export const OTP_LENGTH = 6;

/** Validates the one-time code typed after the SMS; spaces are ignored. */
export function validateOtpCode(code: string): 'codeRequired' | 'codeInvalid' | null {
  const digits = code.replace(/\s/g, '');
  if (!digits) return 'codeRequired';
  return new RegExp(`^\\d{${OTP_LENGTH}}$`).test(digits) ? null : 'codeInvalid';
}

/** i18n interpolation values for the `auth.validation.*` messages. */
export const authLimits = {
  min: MIN_PASSWORD_LENGTH,
  max: MAX_PASSWORD_LENGTH,
  emailMax: MAX_EMAIL_LENGTH,
  codeLength: OTP_LENGTH,
} as const;
