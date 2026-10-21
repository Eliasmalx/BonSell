import { router } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/screen';
import { SignInRequired } from '@/components/sign-in-required';
import { PublishForm } from '@/features/publish/components/publish-form';
import { useListingEditor } from '@/features/publish/hooks/use-listing-editor';

export default function PublishScreen() {
  const { t } = useTranslation();
  const onSaved = useCallback((listingId: string) => {
    router.push({ pathname: '/listing/[id]', params: { id: listingId, published: '1' } });
  }, []);
  const editor = useListingEditor('create', onSaved);

  if (!editor.signedIn) {
    return <SignInRequired title={t('publish.title')} description={t('auth.signInToPublish')} />;
  }

  return (
    <Screen title={t('publish.title')}>
      <PublishForm {...editor.formProps} />
    </Screen>
  );
}
