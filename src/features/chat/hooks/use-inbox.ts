import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';

import { fetchInbox, subscribeToInbox } from '@/features/chat/inbox-api';
import { useRefetchOnFocus } from '@/hooks/use-refetch-on-focus';
import { toConversationItems } from '@/lib/conversations';
import { reportError } from '@/lib/monitoring';
import { LISTING_IMAGES_BUCKET } from '@/lib/publish-listing';
import { useSupabase } from '@/lib/supabase';

/**
 * The inbox, kept live: reloaded on every visit (e.g. after reading a
 * conversation) and whenever a conversation changes. A failed reload keeps
 * the list already shown.
 */
export function useInbox(userId: string | undefined) {
  const supabase = useSupabase();
  const [refreshing, setRefreshing] = useState(false);

  const query = useQuery({
    queryKey: ['inbox', userId],
    enabled: Boolean(supabase && userId),
    queryFn: async () => {
      try {
        return await fetchInbox(supabase!);
      } catch (error) {
        reportError('Fetch conversations', error);
        throw error;
      }
    },
  });
  const { refetch } = query;
  useRefetchOnFocus(refetch);

  useEffect(() => {
    if (!supabase || !userId) return;
    return subscribeToInbox(supabase, userId, () => void refetch());
  }, [supabase, userId, refetch]);

  const rows = query.data;
  const conversations = useMemo(
    () =>
      supabase && userId && rows
        ? toConversationItems(
            rows,
            userId,
            (path) =>
              supabase.storage.from(LISTING_IMAGES_BUCKET).getPublicUrl(path).data.publicUrl,
          )
        : [],
    [supabase, userId, rows],
  );

  return {
    conversations,
    loading: query.isPending,
    failed: query.isError && conversations.length === 0,
    retry: () => void refetch(),
    refreshing,
    refresh: async () => {
      setRefreshing(true);
      try {
        await refetch();
      } finally {
        setRefreshing(false);
      }
    },
  };
}
