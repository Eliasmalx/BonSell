import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { fetchFavoriteRows } from '@/features/favorites/api';
import { useRefetchOnFocus } from '@/hooks/use-refetch-on-focus';
import { toFavoriteListings } from '@/lib/favorites';
import { reportError } from '@/lib/monitoring';
import { LISTING_IMAGES_BUCKET } from '@/lib/publish-listing';
import { useSupabase } from '@/lib/supabase';

/**
 * The saved listings as cards, reloaded on every visit (favorites change on
 * other screens). `onLoad` refreshes the heart ids with the list, so a tap
 * never toggles stale state.
 */
export function useFavoriteListings(userId: string | undefined, onLoad: () => Promise<void>) {
  const supabase = useSupabase();
  const [refreshing, setRefreshing] = useState(false);

  const query = useQuery({
    queryKey: ['favorite-listings', userId],
    enabled: Boolean(supabase && userId),
    queryFn: async () => {
      try {
        const [rows] = await Promise.all([fetchFavoriteRows(supabase!, userId!), onLoad()]);
        return rows;
      } catch (error) {
        reportError('Fetch favorites', error);
        throw error;
      }
    },
  });
  useRefetchOnFocus(query.refetch);

  const rows = query.data;
  const favorites = useMemo(
    () =>
      supabase && rows
        ? toFavoriteListings(
            rows,
            (path) =>
              supabase.storage.from(LISTING_IMAGES_BUCKET).getPublicUrl(path).data.publicUrl,
          )
        : [],
    [supabase, rows],
  );

  return {
    favorites,
    loading: query.isPending,
    failed: query.isError && !query.data,
    retry: () => void query.refetch(),
    refreshing,
    refresh: async () => {
      setRefreshing(true);
      try {
        await query.refetch();
      } finally {
        setRefreshing(false);
      }
    },
  };
}
