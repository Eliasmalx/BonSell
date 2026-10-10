import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/screen';
import { EmptyState } from '@/components/states';

export default function HomeScreen() {
  const { t } = useTranslation();

  return (
    <Screen title={t('home.title')}>
      <EmptyState title={t('home.empty.title')} description={t('home.empty.description')} />
    </Screen>
  );
}
