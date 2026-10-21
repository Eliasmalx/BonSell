import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { fetchOwnProfile, setPhoneRevealed, type OwnProfile } from '@/features/profile/api';
import { useRefetchOnFocus } from '@/hooks/use-refetch-on-focus';
import { reportError } from '@/lib/monitoring';
import { useSupabase } from '@/lib/supabase';

/**
 * The profile hub's data, refreshed when the tab regains focus (e.g. after
 * editing the profile). A failed refresh keeps what is shown.
 */
export function useOwnProfile(userId: string | undefined) {
  const supabase = useSupabase();
  const queryClient = useQueryClient();
  const queryKey = ['own-profile', userId] as const;

  const query = useQuery({
    queryKey,
    enabled: Boolean(supabase && userId),
    queryFn: () => fetchOwnProfile(supabase!, userId!),
  });
  useRefetchOnFocus(query.refetch);

  // Optimistic: the switch moves at once and goes back if saving fails.
  const phone = useMutation({
    mutationFn: (revealed: boolean) => setPhoneRevealed(supabase!, userId!, revealed),
    onMutate: (revealed) => {
      const previous = queryClient.getQueryData<OwnProfile>(queryKey);
      queryClient.setQueryData<OwnProfile>(queryKey, (data) =>
        data ? { ...data, phoneRevealed: revealed } : data,
      );
      return { previous };
    },
    onError: (error, _revealed, context) => {
      reportError('Update phone visibility', error);
      queryClient.setQueryData(queryKey, context?.previous);
    },
  });

  return {
    data: query.data,
    loading: query.isPending,
    failed: query.isError && !query.data,
    retry: () => void query.refetch(),
    setPhoneRevealed: (revealed: boolean) => phone.mutate(revealed),
    savingPhone: phone.isPending,
    phoneError: phone.isError,
  };
}
