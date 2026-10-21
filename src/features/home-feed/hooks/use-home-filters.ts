import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { areaLabel } from '@/hooks/use-areas';
import { useFormatPrice } from '@/hooks/use-format-price';
import {
  emptyHomeFilters,
  parseHomeParams,
  toHomeParams,
  type HomeFilters,
  type SortOption,
} from '@/lib/listing-search';
import { parsePriceToCents } from '@/lib/price';

const SORT_CHIP_LABELS: Record<Exclude<SortOption, 'newest'>, string> = {
  price_asc: 'home.sortPriceAsc',
  price_desc: 'home.sortPriceDesc',
};

export type FilterChip = { key: string; label: string; onRemove: () => void };

/**
 * Search and filters live in the URL (see listing-search.ts), so the browser
 * back button works and searches can be shared. Applying filters pushes a new URL.
 */
export function useHomeFilters() {
  const { t } = useTranslation();
  const formatPrice = useFormatPrice();
  const params = useLocalSearchParams();
  const filtersKey = JSON.stringify(toHomeParams(parseHomeParams(params)));
  // eslint-disable-next-line react-hooks/exhaustive-deps -- recomputed only when the filters change
  const filters = useMemo(() => parseHomeParams(params), [filtersKey]);

  // The search field follows the URL (e.g. browser back to an earlier search).
  const [draftQuery, setDraftQuery] = useState(filters.q);
  const [syncedQuery, setSyncedQuery] = useState(filters.q);
  if (syncedQuery !== filters.q) {
    setSyncedQuery(filters.q);
    setDraftQuery(filters.q);
  }

  const apply = (next: HomeFilters) => router.push({ pathname: '/', params: toHomeParams(next) });

  const priceLabel = () => {
    const min = parsePriceToCents(filters.min);
    const max = parsePriceToCents(filters.max);
    if (min !== null && max !== null) {
      return t('home.priceRange', { min: formatPrice(min), max: formatPrice(max) });
    }
    if (min !== null) return t('home.priceFrom', { price: formatPrice(min) });
    if (max !== null) return t('home.priceUpTo', { price: formatPrice(max) });
    return null;
  };

  // Active filters as removable chips, in the order they narrow the results.
  const chips: FilterChip[] = [];
  if (filters.category) {
    chips.push({
      key: 'category',
      label: t(`categories.${filters.category}`, { defaultValue: filters.category }),
      onRemove: () => apply({ ...filters, category: null }),
    });
  }
  if (filters.area) {
    chips.push({
      key: 'area',
      label: areaLabel(t, filters.area),
      onRemove: () => apply({ ...filters, area: null }),
    });
  }
  const price = priceLabel();
  if (price) {
    chips.push({
      key: 'price',
      label: price,
      onRemove: () => apply({ ...filters, min: '', max: '' }),
    });
  }
  if (filters.sort !== 'newest') {
    chips.push({
      key: 'sort',
      label: t(SORT_CHIP_LABELS[filters.sort]),
      onRemove: () => apply({ ...filters, sort: 'newest' }),
    });
  }

  return {
    filters,
    filtersKey,
    chips,
    apply,
    draftQuery,
    setDraftQuery,
    submitSearch: () => apply({ ...filters, q: draftQuery }),
    clearSearch: () => {
      setDraftQuery('');
      if (filters.q) apply({ ...filters, q: '' });
    },
    /** Keeps the search text, drops everything else. */
    clearFilters: () => apply({ ...emptyHomeFilters, q: filters.q }),
    clearAll: () => apply(emptyHomeFilters),
  };
}
