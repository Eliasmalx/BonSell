import {
  MIN_PASSWORD_LENGTH,
  validateCredentials,
  validateEmail,
  validatePasswordConfirmation,
} from '@/lib/auth-validation';

describe('validateEmail', () => {
  it('requires a value', () => {
    expect(validateEmail('   ')).toBe('emailRequired');
  });

  it('rejects malformed addresses', () => {
    expect(validateEmail('not-an-email')).toBe('emailInvalid');
    expect(validateEmail('user@')).toBe('emailInvalid');
  });

  it('accepts a valid address', () => {
    expect(validateEmail('user@example.com')).toBeNull();
  });
});

describe('validatePasswordConfirmation', () => {
  it('rejects a password shorter than the minimum', () => {
    expect(validatePasswordConfirmation('123', '123')).toBe('passwordShort');
  });

  it('rejects mismatched passwords', () => {
    expect(validatePasswordConfirmation('secret123', 'secret124')).toBe('passwordMismatch');
  });

  it('accepts matching passwords', () => {
    expect(validatePasswordConfirmation('secret123', 'secret123')).toBeNull();
  });
});

describe('validateCredentials', () => {
  it('requires a password when signing in', () => {
    expect(validateCredentials({ mode: 'signIn', email: 'user@example.com', password: '' })).toBe(
      'passwordRequired',
    );
  });

  it('does not check length when signing in', () => {
    expect(
      validateCredentials({ mode: 'signIn', email: 'user@example.com', password: '123' }),
    ).toBeNull();
  });

  it('checks email before password when signing in', () => {
    expect(validateCredentials({ mode: 'signIn', email: 'bad', password: '' })).toBe(
      'emailInvalid',
    );
  });

  it('requires matching confirmation when signing up', () => {
    expect(
      validateCredentials({
        mode: 'signUp',
        email: 'user@example.com',
        password: 'secret123',
        confirmPassword: 'secret124',
      }),
    ).toBe('passwordMismatch');
  });

  it('accepts valid sign-up credentials', () => {
    expect(
      validateCredentials({
        mode: 'signUp',
        email: 'user@example.com',
        password: 'secret123',
        confirmPassword: 'secret123',
      }),
    ).toBeNull();
  });

  it('tracks the configured minimum password length', () => {
    expect(MIN_PASSWORD_LENGTH).toBe(6);
  });
});
