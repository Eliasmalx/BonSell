import { useCallback, useState } from 'react';

import {
  emptyListingForm,
  firstErrorField,
  validateListingForm,
  type ListingFormErrors,
  type ListingFormField,
  type ListingFormValues,
} from '@/lib/listing-validation';
import { parsePriceToCents } from '@/lib/price';

/** The error each form value can have, cleared as soon as it is edited. */
const VALUE_FIELD: Partial<Record<keyof ListingFormValues, ListingFormField>> = {
  title: 'title',
  description: 'description',
  categoryId: 'category',
  areaId: 'area',
  price: 'price',
};

/** The listing form's values, validation errors and the field to scroll to. */
export function useListingForm() {
  const [values, setValues] = useState<ListingFormValues>(emptyListingForm);
  const [errors, setErrors] = useState<ListingFormErrors>({});
  /** Changes on every failed validation, so the form scrolls to the first error. */
  const [scrollTarget, setScrollTarget] = useState<{
    field: ListingFormField;
    attempt: number;
  } | null>(null);

  const setField = useCallback(
    <K extends keyof ListingFormValues>(field: K, value: ListingFormValues[K]) => {
      setValues((prev) => ({ ...prev, [field]: value }));
      const errorField = VALUE_FIELD[field];
      if (!errorField) return;
      setErrors((prev) => {
        if (!prev[errorField]) return prev;
        const next = { ...prev };
        delete next[errorField];
        return next;
      });
    },
    [],
  );

  /** Shows the errors and scrolls to the first one; true when the form is valid. */
  const validate = useCallback(() => {
    const next = validateListingForm(values, parsePriceToCents);
    setErrors(next);
    const first = firstErrorField(next);
    if (first) setScrollTarget((prev) => ({ field: first, attempt: (prev?.attempt ?? 0) + 1 }));
    return !first;
  }, [values]);

  return { values, setValues, errors, setErrors, setField, scrollTarget, validate };
}
