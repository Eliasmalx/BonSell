export type AuthMode = 'signIn' | 'signUp';

export type AuthValidationError =
  | 'emailRequired'
  | 'emailInvalid'
  | 'passwordRequired'
  | 'passwordShort'
  | 'passwordMismatch';

/** Matches the `minimum_password_length` configured in supabase/config.toml. */
export const MIN_PASSWORD_LENGTH = 6;

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export function validateEmail(email: string): AuthValidationError | null {
  const trimmed = email.trim();
  if (!trimmed) return 'emailRequired';
  if (!EMAIL_PATTERN.test(trimmed)) return 'emailInvalid';
  return null;
}

export function validatePasswordConfirmation(
  password: string,
  confirmPassword: string
): AuthValidationError | null {
  if (password.length < MIN_PASSWORD_LENGTH) return 'passwordShort';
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
 * `auth.validation.*`, or null when the input is valid.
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
