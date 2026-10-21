import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { fetchListingDraft } from '@/features/publish/api';
import { PublishForm } from '@/features/publish/components/publish-form';
import { useListingEditor } from '@/features/publish/hooks/use-listing-editor';
import { useAuth } from '@/lib/auth-provider';
import { reportError } from '@/lib/monitoring';
import { goBackOr } from '@/lib/navigation';
import { useSupabase } from '@/lib/supabase';

/** Edit a listing's photos, text, category, area and price. Status is changed from the listing or "My listings". */
export default function EditListingScreen() {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const { user } = useAuth();
  const userId = user?.id;
  const { id } = useLocalSearchParams<{ id: string }>();
  const onSaved = useCallback(() => goBackOr('/(tabs)/my-listings'), []);
  const { formProps, load } = useListingEditor('edit', onSaved);

  // Never cached: the form takes the values once, so they must be fresh.
  const query = useQuery({
    queryKey: ['listing-draft', id, userId],
    enabled: Boolean(supabase && userId && id),
    staleTime: 0,
    gcTime: 0,
    queryFn: async () => {
      try {
        return await fetchListingDraft(supabase!, id!, userId!);
      } catch (error) {
        reportError('Load listing for edit', error);
        throw error;
      }
    },
  });
  const draft = query.data;
  useEffect(() => {
    if (draft) load(draft);
  }, [draft, load]);

  const content = draft ? (
    <PublishForm {...formProps} />
  ) : draft === null ? (
    <EmptyState title={t('listing.notFound')} description={t('listing.notFoundDesc')} />
  ) : query.isError ? (
    <ErrorState
      title={t('listing.fetchError')}
      actionLabel={t('common.retry')}
      onAction={() => void query.refetch()}
    />
  ) : (
    <LoadingState message={t('common.loading')} />
  );

  return <Screen title={t('listing.edit')}>{content}</Screen>;
}
