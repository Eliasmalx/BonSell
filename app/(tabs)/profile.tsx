import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/screen';
import { EmptyState } from '@/components/states';

export default function ProfileScreen() {
  const { t } = useTranslation();

  return (
    <Screen title={t('profile.title')}>
      <EmptyState
        icon="person-outline"
        title={t('profile.placeholder.title')}
        description={t('profile.placeholder.description')}
      />
    </Screen>
  );
}
