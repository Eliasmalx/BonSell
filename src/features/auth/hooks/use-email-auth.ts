import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard } from 'react-native';

import { authErrorKey, isEmailNotConfirmed } from '@/lib/auth-errors';
import { useAuth } from '@/lib/auth-provider';
import {
  authLimits,
  validateCredentials,
  type AuthMode,
  type AuthValidationError,
} from '@/lib/auth-validation';

type AuthField = 'email' | 'password' | 'confirm';

/** Which field shows each validation error. */
function errorField(error: AuthValidationError): AuthField {
  if (error.startsWith('email')) return 'email';
  return error === 'passwordMismatch' ? 'confirm' : 'password';
}

/**
 * Email + password sign-in and sign-up. A new account that must confirm its
 * email calls `onNeedsConfirmation`; otherwise the AuthGate takes over.
 */
export function useEmailAuth(mode: AuthMode, onNeedsConfirmation: (email: string) => void) {
  const { t } = useTranslation();
  const { signInWithPassword, signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [fieldError, setFieldError] = useState<AuthValidationError | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);

  const clearErrors = () => {
    setFieldError(null);
    setServerError(null);
    setUnconfirmed(false);
  };

  const submit = async () => {
    Keyboard.dismiss();
    const validationError = validateCredentials({ mode, email, password, confirmPassword });
    clearErrors();
    setFieldError(validationError);
    if (validationError) return;

    setLoading(true);
    const trimmedEmail = email.trim();
    if (mode === 'signUp') {
      const { error, needsConfirmation } = await signUp(trimmedEmail, password);
      setLoading(false);
      if (error) setServerError(t(authErrorKey(error, 'signUp')));
      else if (needsConfirmation) onNeedsConfirmation(trimmedEmail);
      return;
    }

    const { error } = await signInWithPassword(trimmedEmail, password);
    setLoading(false);
    if (error) {
      setServerError(t(authErrorKey(error, 'signIn')));
      setUnconfirmed(isEmailNotConfirmed(error));
    }
  };

  return {
    email,
    setEmail,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    /** After confirming the email, the passwords are typed again. */
    clearPasswords: () => {
      setPassword('');
      setConfirmPassword('');
    },
    loading,
    serverError,
    /** Sign-in refused because the email is not confirmed yet: offer to resend it. */
    unconfirmed,
    clearErrors,
    messageFor: (field: AuthField) =>
      fieldError && errorField(fieldError) === field
        ? t(`auth.validation.${fieldError}`, authLimits)
        : null,
    submit: () => void submit(),
  };
}
