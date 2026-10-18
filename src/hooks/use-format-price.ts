import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { formatPrice } from '@/lib/price';

/** Formats listing prices for the current language; 0 shows the "Free" label. */
export function useFormatPrice() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || 'en';

  return useCallback(
    (cents: number) => (cents === 0 ? t('listing.free') : formatPrice(cents, locale)),
    [locale, t],
  );
}
