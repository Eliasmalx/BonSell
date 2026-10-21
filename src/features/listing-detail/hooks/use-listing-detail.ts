import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import {
  fetchListingDetail,
  type ListingDetailData,
  type OwnerStatusChange,
} from '@/features/listing-detail/api';
import { useRefetchOnFocus } from '@/hooks/use-refetch-on-focus';
import { updateOwnListingStatus } from '@/lib/listing-status';
import { reportError } from '@/lib/monitoring';
import { LISTING_IMAGES_BUCKET } from '@/lib/publish-listing';
import { useSupabase } from '@/lib/supabase';

export const listingDetailKey = (id: string | undefined) => ['listing-detail', id] as const;

/**
 * A listing with its photo urls. Reloaded whenever the screen regains focus
 * (e.g. back from "Edit"); a failed reload keeps the listing already shown.
 */
export function useListingDetail(id: string | undefined) {
  const supabase = useSupabase();
  const queryClient = useQueryClient();
  const key = listingDetailKey(id);

  const query = useQuery({
    queryKey: key,
    enabled: Boolean(supabase && id),
    queryFn: async () => {
      try {
        return await fetchListingDetail(supabase!, id!);
      } catch (error) {
        reportError('Fetch listing', error);
        throw error;
      }
    },
  });

  const { refetch } = query;
  useRefetchOnFocus(refetch);

  const imagePaths = query.data?.imagePaths;
  const images = useMemo(
    () =>
      supabase && imagePaths
        ? imagePaths.map(
            (path) =>
              supabase.storage.from(LISTING_IMAGES_BUCKET).getPublicUrl(path).data.publicUrl,
          )
        : [],
    [supabase, imagePaths],
  );

  const statusMutation = useMutation({
    mutationFn: (input: { userId: string; status: OwnerStatusChange }) =>
      updateOwnListingStatus(supabase!, { id: id!, ...input }),
    onSuccess: (_, { status }) => {
      queryClient.setQueryData<ListingDetailData | null>(key, (current) =>
        current ? { ...current, listing: { ...current.listing, status } } : current,
      );
      // My listings and the profile's active count show the status too.
      void queryClient.invalidateQueries({ queryKey: ['my-listings'] });
      void queryClient.invalidateQueries({ queryKey: ['own-profile'] });
    },
  });

  return {
    /** Undefined while loading; null when the listing does not exist or is hidden. */
    data: query.data,
    images,
    loading: query.isPending,
    /** Only when there is nothing to show; a failed background reload is ignored. */
    failed: query.isError && query.data === undefined,
    retry: () => void refetch(),
    changeStatus: statusMutation.mutateAsync,
    changingStatus: statusMutation.isPending,
  };
}
