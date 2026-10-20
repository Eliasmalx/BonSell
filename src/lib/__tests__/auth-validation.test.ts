import {
  MAX_EMAIL_LENGTH,
  MIN_PASSWORD_LENGTH,
  validateCredentials,
  validateEmail,
  validateNewPassword,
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
    expect(validatePasswordConfirmation('1234567', '1234567')).toBe('passwordShort');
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
    expect(MIN_PASSWORD_LENGTH).toBe(8);
  });
});

describe('validateEmail limits', () => {
  it('rejects addresses longer than the maximum', () => {
    expect(validateEmail(`${'a'.repeat(MAX_EMAIL_LENGTH)}@x.co`)).toBe('emailTooLong');
  });

  it('rejects spaces inside the address', () => {
    expect(validateEmail('us er@example.com')).toBe('emailInvalid');
  });
});

describe('validateNewPassword', () => {
  it('accepts letters, digits, symbols and inner spaces', () => {
    expect(validateNewPassword('Abc 123!@#$%^&*()_+-=[]{};:,.<>/?~')).toBeNull();
  });

  it('rejects accents, emoji and other non-ASCII characters', () => {
    expect(validateNewPassword('contraseña1')).toBe('passwordCharacters');
    expect(validateNewPassword('password🔥1')).toBe('passwordCharacters');
    expect(validateNewPassword('pass\tword1')).toBe('passwordCharacters');
  });

  it('rejects leading or trailing spaces', () => {
    expect(validateNewPassword(' secret123')).toBe('passwordSpaces');
    expect(validateNewPassword('secret123 ')).toBe('passwordSpaces');
  });

  it('enforces the length range', () => {
    expect(validateNewPassword('a'.repeat(7))).toBe('passwordShort');
    expect(validateNewPassword('a'.repeat(8))).toBeNull();
    expect(validateNewPassword('a'.repeat(72))).toBeNull();
    expect(validateNewPassword('a'.repeat(73))).toBe('passwordLong');
  });

  it('is not applied when signing in with an existing password', () => {
    expect(
      validateCredentials({ mode: 'signIn', email: 'user@example.com', password: 'ñ 1 ' }),
    ).toBeNull();
  });
});
