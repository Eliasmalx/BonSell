import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { fetchOwnListingRows } from '@/features/my-listings/api';
import { useRefetchOnFocus } from '@/hooks/use-refetch-on-focus';
import { updateOwnListingStatus, type OwnerStatus } from '@/lib/listing-status';
import { reportError } from '@/lib/monitoring';
import { toOwnListings, type OwnListingRow } from '@/lib/my-listings';
import { LISTING_IMAGES_BUCKET } from '@/lib/publish-listing';
import { useSupabase } from '@/lib/supabase';

/**
 * The owner's listings, reloaded on every visit (they change on "Publish",
 * "Edit" and the listing screen), with quick status changes and deletion.
 */
export function useMyListings(userId: string | undefined) {
  const supabase = useSupabase();
  const queryClient = useQueryClient();
  const queryKey = ['my-listings', userId] as const;
  const [refreshing, setRefreshing] = useState(false);

  const query = useQuery({
    queryKey,
    enabled: Boolean(supabase && userId),
    queryFn: async () => {
      try {
        return await fetchOwnListingRows(supabase!, userId!);
      } catch (error) {
        reportError('Fetch my listings', error);
        throw error;
      }
    },
  });
  useRefetchOnFocus(query.refetch);

  const rows = query.data;
  const listings = useMemo(
    () =>
      supabase && rows
        ? toOwnListings(
            rows,
            (path) =>
              supabase.storage.from(LISTING_IMAGES_BUCKET).getPublicUrl(path).data.publicUrl,
          )
        : [],
    [supabase, rows],
  );

  const status = useMutation({
    mutationFn: (input: { id: string; status: OwnerStatus }) =>
      updateOwnListingStatus(supabase!, { ...input, userId: userId! }),
    onSuccess: (_, input) => {
      queryClient.setQueryData<OwnListingRow[]>(queryKey, (current) =>
        input.status === 'deleted'
          ? current?.filter((row) => row.id !== input.id)
          : current?.map((row) => (row.id === input.id ? { ...row, status: input.status } : row)),
      );
      // The profile's active count and the listing screen show the status too.
      void queryClient.invalidateQueries({ queryKey: ['own-profile'] });
      void queryClient.invalidateQueries({ queryKey: ['listing-detail', input.id] });
    },
    onError: (error) => reportError('Update listing status', error),
  });

  return {
    listings,
    loading: query.isPending,
    failed: query.isError && listings.length === 0,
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
    changeStatus: (id: string, next: OwnerStatus) => status.mutate({ id, status: next }),
    busyId: status.isPending ? status.variables?.id : undefined,
    statusFailed: status.isError,
  };
}
