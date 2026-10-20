import { authErrorKey, isEmailNotConfirmed } from '@/lib/auth-errors';
import {
  sanitizeReturnTo,
  setPendingReturnTo,
  signInHref,
  takePendingReturnTo,
} from '@/lib/return-to';

describe('authErrorKey', () => {
  it('maps known Supabase codes to precise messages', () => {
    expect(authErrorKey({ code: 'invalid_credentials', status: 400 }, 'signIn')).toBe(
      'auth.errors.invalidCredentials',
    );
    expect(authErrorKey({ code: 'email_not_confirmed' }, 'signIn')).toBe(
      'auth.errors.emailNotConfirmed',
    );
    expect(authErrorKey({ code: 'user_already_exists' }, 'signUp')).toBe(
      'auth.errors.alreadyRegistered',
    );
    expect(authErrorKey({ code: 'over_email_send_rate_limit' }, 'forgot')).toBe(
      'auth.errors.tooManyEmails',
    );
  });

  it('recognises network failures and rate limits without a code', () => {
    expect(authErrorKey({ name: 'AuthRetryableFetchError', status: 0 }, 'signIn')).toBe(
      'auth.errors.network',
    );
    expect(authErrorKey({ status: 429 }, 'signUp')).toBe('auth.errors.tooManyAttempts');
  });

  it('falls back to the message of the action', () => {
    expect(authErrorKey({ code: 'something_new', status: 500 }, 'signUp')).toBe(
      'auth.signin.errorSignUp',
    );
    expect(authErrorKey(null, 'newPassword')).toBe('auth.reset.error');
  });

  it('detects an unconfirmed email', () => {
    expect(isEmailNotConfirmed({ code: 'email_not_confirmed' })).toBe(true);
    expect(isEmailNotConfirmed({ code: 'invalid_credentials' })).toBe(false);
    expect(isEmailNotConfirmed(null)).toBe(false);
  });
});

describe('sanitizeReturnTo', () => {
  it('accepts in-app paths', () => {
    expect(sanitizeReturnTo('/listing/abc')).toBe('/listing/abc');
    expect(sanitizeReturnTo('/?category=pets&q=cat')).toBe('/?category=pets&q=cat');
    expect(sanitizeReturnTo(['/user/1'])).toBe('/user/1');
  });

  it('rejects external URLs and protocol-relative paths', () => {
    expect(sanitizeReturnTo('https://evil.com')).toBeNull();
    expect(sanitizeReturnTo('//evil.com')).toBeNull();
    expect(sanitizeReturnTo('/\\evil.com')).toBeNull();
    expect(sanitizeReturnTo('listing/1')).toBeNull();
    expect(sanitizeReturnTo(undefined)).toBeNull();
  });

  it('rejects the auth screens themselves', () => {
    expect(sanitizeReturnTo('/(auth)/signin')).toBeNull();
    expect(sanitizeReturnTo('/signin')).toBeNull();
    expect(sanitizeReturnTo('/onboarding')).toBeNull();
    expect(sanitizeReturnTo('/callback?code=1')).toBeNull();
  });
});

describe('pending return-to', () => {
  it('is taken once', () => {
    setPendingReturnTo('/listing/1');
    expect(takePendingReturnTo()).toBe('/listing/1');
    expect(takePendingReturnTo()).toBeNull();
  });

  it('ignores unsafe values', () => {
    setPendingReturnTo('https://evil.com');
    expect(takePendingReturnTo()).toBeNull();
  });
});

describe('signInHref', () => {
  it('carries a safe destination', () => {
    expect(signInHref('/listing/1')).toEqual({
      pathname: '/(auth)/signin',
      params: { returnTo: '/listing/1' },
    });
    expect(signInHref('//evil.com')).toEqual({ pathname: '/(auth)/signin', params: {} });
  });
});
