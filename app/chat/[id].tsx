import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';

import { ChatComposer } from '@/components/chat-composer';
import { ChatHeader } from '@/components/chat-header';
import { RateUserPanel } from '@/components/rate-user-panel';
import { SafetyTips } from '@/components/safety-tips';
import { Screen } from '@/components/screen';
import { ErrorState, LoadingState } from '@/components/states';
import { ChatMessageItem } from '@/features/chat/components/chat-message-item';
import { useChatThread } from '@/features/chat/hooks/use-chat-thread';
import { useConversationRating } from '@/features/chat/hooks/use-conversation-rating';
import { useAuth } from '@/lib/auth-provider';
import { seenMessageId } from '@/lib/chat-thread';
import { reportHref } from '@/lib/reports';
import { spacing, typeScale, useTheme } from '@/theme/tokens';

export default function ChatThread() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = user?.id;
  const [text, setText] = useState('');

  const thread = useChatThread(id, userId);
  const { conversation, messages } = thread;
  const otherPerson = conversation
    ? conversation.buyer_id === userId
      ? conversation.seller
      : conversation.buyer
    : null;
  const rating = useConversationRating({
    conversationId: id,
    conversation,
    messages,
    userId,
    otherPersonId: otherPerson?.id,
    alreadyRated: thread.alreadyRated,
    onRated: thread.markRated,
  });

  if (thread.loading) {
    return (
      <Screen title={t('chat.title')}>
        <LoadingState message={t('common.loading')} />
      </Screen>
    );
  }

  if (thread.loadError || !conversation) {
    return (
      <Screen title={t('chat.title')}>
        <ErrorState
          title={t('chat.loadError')}
          actionLabel={t('common.retry')}
          onAction={thread.reload}
        />
      </Screen>
    );
  }

  const send = () => {
    const body = text.trim();
    if (!body) return;
    // Cleared at once, so a double tap sends nothing.
    setText('');
    thread.send(body);
  };

  const now = new Date();
  const seenId = userId ? seenMessageId(messages, userId) : null;
  // Inverted list: newest first, so it opens at the bottom and stays there as messages arrive.
  const newestFirst = [...messages].reverse();

  return (
    <Screen title={t('chat.title')}>
      <View style={styles.header}>
        <ChatHeader
          person={otherPerson}
          listingTitle={conversation.listings?.title}
          onOpenProfile={() => {
            if (otherPerson) router.push(`/user/${otherPerson.id}`);
          }}
          onOpenListing={() => router.push(`/listing/${conversation.listing_id}`)}
          onReport={
            otherPerson
              ? () => router.push(reportHref({ type: 'user', id: otherPerson.id }))
              : undefined
          }
        />
        {otherPerson ? (
          <RateUserPanel
            name={otherPerson.display_name || t('common.unknown')}
            state={rating.state}
            onSubmit={rating.rate}
          />
        ) : null}
      </View>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <FlatList
          inverted
          data={newestFirst}
          renderItem={({ item, index }) => (
            <ChatMessageItem
              message={item}
              older={newestFirst[index + 1]}
              mine={item.sender_id === userId}
              seen={item.id === seenId}
              now={now}
              onRetry={thread.retry}
            />
          )}
          keyExtractor={(item) => item.id}
          extraData={seenId}
          contentContainerStyle={[styles.list, messages.length === 0 && styles.listEmpty]}
          ListEmptyComponent={
            // Before the first message: who to greet, and how to stay safe.
            <View style={styles.emptyContent}>
              <Text style={[styles.empty, { color: colors.textSecondary }]}>
                {t('chat.startConversation', {
                  name: otherPerson?.display_name || t('chat.unknownUser'),
                })}
              </Text>
              <SafetyTips />
            </View>
          }
          keyboardShouldPersistTaps="handled"
        />
        <ChatComposer value={text} onChangeText={setText} onSend={send} />
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { gap: spacing.two, paddingBottom: spacing.two },
  list: { paddingVertical: spacing.three },
  // Inverted lists already flip ListEmptyComponent back upright.
  listEmpty: { flexGrow: 1, justifyContent: 'center' },
  emptyContent: { gap: spacing.three },
  empty: { ...typeScale.bodySmall, textAlign: 'center', paddingHorizontal: spacing.four },
});
