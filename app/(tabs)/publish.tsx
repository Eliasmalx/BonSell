import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/screen';
import { EmptyState } from '@/components/states';

export default function PublishScreen() {
  const { t } = useTranslation();

  return (
    <Screen title={t('publish.title')}>
      <EmptyState
        icon="add-circle-outline"
        title={t('publish.placeholder.title')}
        description={t('publish.placeholder.description')}
      />
    </Screen>
  );
}
