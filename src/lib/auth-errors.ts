export type AuthAction =
  'signIn' | 'signUp' | 'forgot' | 'newPassword' | 'resend' | 'sendCode' | 'verifyCode';

/** Fallback message per action when the error has no more specific meaning. */
const FALLBACK: Record<AuthAction, string> = {
  signIn: 'auth.signin.errorSignIn',
  signUp: 'auth.signin.errorSignUp',
  forgot: 'auth.forgot.error',
  newPassword: 'auth.reset.error',
  resend: 'auth.confirm.resendError',
  sendCode: 'auth.phone.sendError',
  verifyCode: 'auth.phone.verifyError',
};

/** Supabase Auth error codes -> `auth.errors.*` keys. */
const BY_CODE: Record<string, string> = {
  invalid_credentials: 'auth.errors.invalidCredentials',
  email_not_confirmed: 'auth.errors.emailNotConfirmed',
  user_already_exists: 'auth.errors.alreadyRegistered',
  email_exists: 'auth.errors.alreadyRegistered',
  over_email_send_rate_limit: 'auth.errors.tooManyEmails',
  over_request_rate_limit: 'auth.errors.tooManyAttempts',
  weak_password: 'auth.errors.weakPassword',
  same_password: 'auth.errors.samePassword',
  signup_disabled: 'auth.errors.signupDisabled',
  email_address_invalid: 'auth.validation.emailInvalid',
  // Phone sign-in.
  otp_expired: 'auth.errors.codeExpired',
  over_sms_send_rate_limit: 'auth.errors.tooManySms',
  sms_send_failed: 'auth.errors.smsFailed',
  phone_provider_disabled: 'auth.errors.phoneDisabled',
};

type AuthErrorLike = { code?: unknown; status?: unknown; name?: unknown } | null | undefined;

/** i18n key that tells the user what went wrong, as precisely as the error allows. */
export function authErrorKey(error: AuthErrorLike, action: AuthAction): string {
  if (!error) return FALLBACK[action];
  const code = typeof error.code === 'string' ? error.code : undefined;
  if (code && BY_CODE[code]) return BY_CODE[code];
  // supabase-js reports a failed request (offline, server down) with status 0.
  if (error.name === 'AuthRetryableFetchError' || error.status === 0) return 'auth.errors.network';
  if (error.status === 429) return 'auth.errors.tooManyAttempts';
  return FALLBACK[action];
}

/** Whether the error means "this email has not been confirmed yet" (offer to resend the link). */
export function isEmailNotConfirmed(error: AuthErrorLike): boolean {
  return error?.code === 'email_not_confirmed';
}
