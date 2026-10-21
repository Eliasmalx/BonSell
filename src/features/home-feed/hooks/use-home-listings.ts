import { useInfiniteQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { fetchHomeListingsPage, mergePages, type HomeListingsPage } from '@/features/home-feed/api';
import type { HomeFilters } from '@/lib/listing-search';
import { reportError } from '@/lib/monitoring';
import { LISTING_IMAGES_BUCKET } from '@/lib/publish-listing';
import { useSupabase } from '@/lib/supabase';

/**
 * The home feed for some filters, page by page. Loaded when the filters change,
 * not on every visit: coming back from a listing keeps the list and the scroll.
 */
export function useHomeListings(filters: HomeFilters, filtersKey: string) {
  const supabase = useSupabase();
  const queryClient = useQueryClient();
  const queryKey = ['home-listings', filtersKey] as const;
  const [refreshing, setRefreshing] = useState(false);

  const query = useInfiniteQuery({
    queryKey,
    enabled: Boolean(supabase),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      try {
        return await fetchHomeListingsPage(supabase!, filters, pageParam);
      } catch (error) {
        reportError('Fetch listings', error);
        throw error;
      }
    },
    getNextPageParam: (last, pages) => (last.hasMore ? pages.length : undefined),
  });

  const pages = query.data?.pages;
  const listings = useMemo(
    () =>
      supabase && pages
        ? mergePages(pages).map((item) => ({
            ...item,
            coverUrl: item.coverPath
              ? supabase.storage.from(LISTING_IMAGES_BUCKET).getPublicUrl(item.coverPath).data
                  .publicUrl
              : null,
          }))
        : [],
    [supabase, pages],
  );

  return {
    listings,
    loading: query.isPending,
    /** The first page failed; a failed next page keeps what is shown. */
    failed: query.isError && !query.data,
    loadingMore: query.isFetchingNextPage,
    loadMore: () => {
      if (query.hasNextPage && !query.isFetching) void query.fetchNextPage();
    },
    retry: () => void query.refetch(),
    refreshing,
    /** Pull to refresh: back to the first page only, keeping it on screen meanwhile. */
    refresh: async () => {
      setRefreshing(true);
      queryClient.setQueryData<InfiniteData<HomeListingsPage, number>>(queryKey, (data) =>
        data ? { pages: data.pages.slice(0, 1), pageParams: data.pageParams.slice(0, 1) } : data,
      );
      try {
        await query.refetch();
      } finally {
        setRefreshing(false);
      }
    },
  };
}
