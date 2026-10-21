import type { SupabaseClient } from '@supabase/supabase-js';

import { parseListingCards, type ListingCardData } from '@/lib/listing-cards';
import { toPrefixTsQuery, type HomeFilters } from '@/lib/listing-search';
import { parsePriceToCents } from '@/lib/price';

export const PAGE_SIZE = 20;

/** A card in the home feed. */
export type HomeListing = ListingCardData;

export type HomeListingsPage = { items: HomeListing[]; hasMore: boolean };

/** One page (0-based) of active listings matching the search and filters. */
export async function fetchHomeListingsPage(
  supabase: SupabaseClient,
  filters: HomeFilters,
  page: number,
): Promise<HomeListingsPage> {
  let query = supabase
    .from('listings')
    .select(
      // LISTING_CARD_COLUMNS, with inner joins when filtering on them.
      `id, title, price_cents, created_at,
       ${filters.category ? 'categories!inner (slug)' : 'categories (slug)'},
       ${filters.area ? 'areas!inner (slug)' : 'areas (slug)'},
       listing_images (storage_path, thumb_path, sort_order)`,
    )
    .eq('status', 'active');

  const tsQuery = toPrefixTsQuery(filters.q);
  if (tsQuery) query = query.textSearch('search_vector', tsQuery, { config: 'simple' });
  if (filters.category) query = query.eq('categories.slug', filters.category);
  if (filters.area) query = query.eq('areas.slug', filters.area);
  const minCents = parsePriceToCents(filters.min);
  const maxCents = parsePriceToCents(filters.max);
  if (minCents !== null) query = query.gte('price_cents', minCents);
  if (maxCents !== null) query = query.lte('price_cents', maxCents);
  if (filters.sort !== 'newest') {
    query = query.order('price_cents', { ascending: filters.sort === 'price_asc' });
  }

  // Newest first, also as the tie-breaker for equal prices (stable pages).
  const { data, error } = await query
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);
  if (error) throw error;

  const items = parseListingCards(data);
  return {
    items,
    hasMore: items.length === PAGE_SIZE,
  };
}

/** The pages in order, without a listing that shifted pages between requests. */
export function mergePages(pages: readonly HomeListingsPage[]): HomeListing[] {
  const seen = new Set<string>();
  return pages.flatMap((page) =>
    page.items.filter((item) => (seen.has(item.id) ? false : (seen.add(item.id), true))),
  );
}
