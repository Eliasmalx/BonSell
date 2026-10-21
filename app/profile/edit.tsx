import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/screen';
import { ErrorState, LoadingState } from '@/components/states';
import { fetchProfileForm } from '@/features/profile/api';
import { EditProfileForm } from '@/features/profile/components/edit-profile-form';
import { useAuth } from '@/lib/auth-provider';
import { reportError } from '@/lib/monitoring';
import { useSupabase } from '@/lib/supabase';

export default function EditProfileScreen() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const supabase = useSupabase();
  const userId = user?.id;

  // The form only shows once the stored profile and contact are loaded, so a
  // save never overwrites them with blanks. Never cached: the form takes its
  // values once, so they must be fresh on every visit.
  const query = useQuery({
    queryKey: ['profile-form', userId],
    enabled: Boolean(supabase && userId),
    staleTime: 0,
    gcTime: 0,
    queryFn: async () => {
      try {
        return await fetchProfileForm(supabase!, userId!);
      } catch (error) {
        reportError('Load profile', error);
        throw error;
      }
    },
  });

  return (
    <Screen title={t('profile.edit')}>
      {query.data ? (
        <EditProfileForm initial={query.data} />
      ) : query.isError ? (
        <ErrorState
          title={t('common.error')}
          actionLabel={t('common.retry')}
          onAction={() => void query.refetch()}
        />
      ) : (
        <LoadingState />
      )}
    </Screen>
  );
}
