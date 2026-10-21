import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { fetchSellerProfile } from '@/features/seller-profile/api';
import { withCoverUrls } from '@/lib/listing-cards';
import { reportError } from '@/lib/monitoring';
import { useSupabase } from '@/lib/supabase';

/** A seller's public profile with reviews and listing cards (with cover urls). */
export function useSellerProfile(userId: string | undefined) {
  const supabase = useSupabase();

  const query = useQuery({
    queryKey: ['seller-profile', userId],
    enabled: Boolean(supabase && userId),
    queryFn: async () => {
      try {
        return await fetchSellerProfile(supabase!, userId!);
      } catch (error) {
        reportError('Fetch profile', error);
        throw error;
      }
    },
  });

  const data = query.data;
  const listings = useMemo(
    () => (supabase && data ? withCoverUrls(supabase, data.listings) : []),
    [supabase, data],
  );

  return {
    /** Undefined while loading; null when the profile does not exist. */
    data,
    listings,
    loading: query.isPending,
    failed: query.isError && query.data === undefined,
    retry: () => void query.refetch(),
  };
}
