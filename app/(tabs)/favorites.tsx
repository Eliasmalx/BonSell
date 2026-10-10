import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/screen';
import { EmptyState } from '@/components/states';

export default function FavoritesScreen() {
  const { t } = useTranslation();

  return (
    <Screen title={t('favorites.title')}>
      <EmptyState
        icon="heart-outline"
        title={t('favorites.empty.title')}
        description={t('favorites.empty.description')}
      />
    </Screen>
  );
}
