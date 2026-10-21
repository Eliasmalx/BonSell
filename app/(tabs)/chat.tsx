import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { ConversationRow } from '@/components/conversation-row';
import { Screen } from '@/components/screen';
import { SignInRequired } from '@/components/sign-in-required';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { useInbox } from '@/features/chat/hooks/use-inbox';
import { useAuth } from '@/lib/auth-provider';
import { formatChatTime } from '@/lib/conversations';
import { spacing, useTheme } from '@/theme/tokens';

/** The signed-in user's conversations, newest activity first, kept live via Realtime. */
export default function ChatScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const { user } = useAuth();
  const inbox = useInbox(user?.id);

  if (!user) {
    return <SignInRequired title={t('chat.title')} description={t('auth.signInToSeeChat')} />;
  }

  const now = new Date();
  const locale = i18n.resolvedLanguage || 'en';

  return (
    <Screen title={t('chat.title')}>
      {inbox.loading ? (
        <LoadingState message={t('common.loading')} />
      ) : inbox.failed ? (
        <ErrorState
          title={t('chat.fetchError')}
          actionLabel={t('common.retry')}
          onAction={inbox.retry}
        />
      ) : inbox.conversations.length === 0 ? (
        <EmptyState
          icon="chatbubbles-outline"
          title={t('chat.empty.title')}
          description={t('chat.empty.description')}
          actionLabel={t('common.browseListings')}
          onAction={() => router.navigate('/')}
        />
      ) : (
        <FlatList
          data={inbox.conversations}
          renderItem={({ item }) => (
            <ConversationRow
              conversation={item}
              timeLabel={formatChatTime(item.activityAt, now, locale, t('chat.yesterday'))}
              onPress={() => router.push(`/chat/${item.id}`)}
            />
          )}
          keyExtractor={(item) => item.id}
          ItemSeparatorComponent={() => (
            <View style={[styles.separator, { backgroundColor: colors.border }]} />
          )}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={inbox.refreshing} onRefresh={() => void inbox.refresh()} />
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { paddingBottom: spacing.five },
  separator: { height: StyleSheet.hairlineWidth },
});
