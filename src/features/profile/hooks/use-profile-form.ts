import { useCallback, useState } from 'react';

import {
  validateProfileForm,
  type ProfileFormErrors,
  type ProfileFormValues,
} from '@/lib/profile-form';

/** Profile form state shared by onboarding and "Edit profile". */
export function useProfileForm(initial: ProfileFormValues) {
  const [values, setValues] = useState<ProfileFormValues>(initial);
  const [errors, setErrors] = useState<ProfileFormErrors>({});

  // Editing a field clears its error.
  const setField = useCallback(
    <K extends keyof ProfileFormValues>(field: K, value: ProfileFormValues[K]) => {
      setValues((prev) => ({ ...prev, [field]: value }));
      setErrors((prev) => {
        if (!(field in prev)) return prev;
        const next = { ...prev };
        delete next[field as keyof ProfileFormErrors];
        return next;
      });
    },
    [],
  );

  return {
    values,
    errors,
    setField,
    /** The normalized phone (or null) when the form is valid; otherwise shows the errors. */
    validate: (): { phoneE164: string | null } | null => {
      const validated = validateProfileForm(values);
      if (!validated.ok) {
        setErrors(validated.errors);
        return null;
      }
      return { phoneE164: validated.phoneE164 };
    },
  };
}
