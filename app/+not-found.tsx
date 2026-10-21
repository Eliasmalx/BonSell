import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/screen';
import { EmptyState } from '@/components/states';

export default function NotFoundScreen() {
  const { t } = useTranslation();

  return (
    <Screen>
      <EmptyState
        icon="compass-outline"
        title={t('notFound.title')}
        description={t('notFound.description')}
        actionLabel={t('notFound.goHome')}
        onAction={() => router.replace('/(tabs)')}
      />
    </Screen>
  );
}
