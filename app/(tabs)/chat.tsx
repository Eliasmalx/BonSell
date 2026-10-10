import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/screen';
import { EmptyState } from '@/components/states';

export default function ChatScreen() {
  const { t } = useTranslation();

  return (
    <Screen title={t('chat.title')}>
      <EmptyState
        icon="chatbubbles-outline"
        title={t('chat.empty.title')}
        description={t('chat.empty.description')}
      />
    </Screen>
  );
}
