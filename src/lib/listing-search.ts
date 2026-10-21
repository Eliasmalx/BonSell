import { parsePriceToCents } from '@/lib/price';

/**
 * Turns what the user typed into a Postgres tsquery for `listings.search_vector`
 * ('simple' config): every word must match, each as a prefix, so "dining tab"
 * finds "Solid wood dining table". Punctuation and tsquery operators are dropped,
 * so any input is safe. Returns null when there is nothing to search for.
 */
export function toPrefixTsQuery(text: string): string | null {
  const words = text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
  return words.length > 0 ? words.map((word) => `${word}:*`).join(' & ') : null;
}

/** Shape of an area slug; an unknown one simply matches no listings. */
const AREA_SLUG = /^[a-z0-9-]{1,40}$/;

export const SORT_OPTIONS = ['newest', 'price_asc', 'price_desc'] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

/**
 * Home search and filters. They live in the URL (?q=&category=&area=&min=&max=&sort=)
 * so the browser back button works and searches can be shared. Prices are in
 * dollars as typed (like the publish form); the area is its slug.
 */
export type HomeFilters = {
  q: string;
  category: string | null;
  area: string | null;
  min: string;
  max: string;
  sort: SortOption;
};

export const emptyHomeFilters: HomeFilters = {
  q: '',
  category: null,
  area: null,
  min: '',
  max: '',
  sort: 'newest',
};

type RawParams = Record<string, string | string[] | undefined>;

function single(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? '';
}

/** Reads the filters from the URL, dropping anything invalid. */
export function parseHomeParams(params: RawParams): HomeFilters {
  const area = single(params.area);
  const min = single(params.min);
  const max = single(params.max);
  const sort = single(params.sort);
  return {
    q: single(params.q),
    category: single(params.category) || null,
    area: AREA_SLUG.test(area) ? area : null,
    min: parsePriceToCents(min) !== null ? min : '',
    max: parsePriceToCents(max) !== null ? max : '',
    sort: (SORT_OPTIONS as readonly string[]).includes(sort) ? (sort as SortOption) : 'newest',
  };
}

/** URL params for the filters; defaults are left out to keep URLs short. */
export function toHomeParams(filters: HomeFilters): Record<string, string> {
  const params: Record<string, string> = {};
  if (filters.q.trim()) params.q = filters.q.trim();
  if (filters.category) params.category = filters.category;
  if (filters.area) params.area = filters.area;
  if (filters.min.trim()) params.min = filters.min.trim();
  if (filters.max.trim()) params.max = filters.max.trim();
  if (filters.sort !== 'newest') params.sort = filters.sort;
  return params;
}

/** Filters set in the "Filters" panel (search and category have their own controls). */
export function panelFilterCount(filters: HomeFilters): number {
  return (
    (filters.area ? 1 : 0) +
    (filters.min || filters.max ? 1 : 0) +
    (filters.sort !== 'newest' ? 1 : 0)
  );
}

export function hasAnyFilter(filters: HomeFilters): boolean {
  return Boolean(filters.q || filters.category || panelFilterCount(filters) > 0);
}

/** i18n key of the error when the price range is impossible, else null. */
export function priceRangeError(min: string, max: string): string | null {
  const minCents = parsePriceToCents(min);
  const maxCents = parsePriceToCents(max);
  if (min.trim() && minCents === null) return 'home.priceInvalid';
  if (max.trim() && maxCents === null) return 'home.priceInvalid';
  if (minCents !== null && maxCents !== null && minCents > maxCents) return 'home.priceRangeError';
  return null;
}
