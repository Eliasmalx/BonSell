import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Formats an ISO date in the active language: "12 Oct", or "12 Oct 2026" with
 * `withYear` (for dates that can be more than a year old, like reviews).
 */
export function useFormatDate({ withYear = false }: { withYear?: boolean } = {}) {
  const { i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || 'en';

  return useCallback(
    (date: string) =>
      new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'short',
        ...(withYear ? { year: 'numeric' } : {}),
      }).format(new Date(date)),
    [locale, withYear],
  );
}
