import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';

import { ChatComposer } from '@/components/chat-composer';
import { ChatHeader } from '@/components/chat-header';
import { MessageBubble } from '@/components/message-bubble';
import { RateUserPanel } from '@/components/rate-user-panel';
import { SafetyTips } from '@/components/safety-tips';
import { Screen } from '@/components/screen';
import { PUBLIC_PROFILE_FIELDS, type PublicProfile } from '@/components/seller-summary';
import { ErrorState, LoadingState } from '@/components/states';
import { useAuth } from '@/lib/auth-provider';
import {
  MESSAGE_SELECT,
  applyReadUpdate,
  confirmSent,
  formatDayLabel,
  formatMessageTime,
  isSameDay,
  mergeIncoming,
  pendingMessage,
  seenMessageId,
  setStatus,
  toChatMessage,
  type ChatMessage,
  type MessageRow,
} from '@/lib/chat-thread';
import { getRateLimit, rateLimitMessage } from '@/lib/rate-limits';
import { canRateConversation, hasRatedConversation, submitRating } from '@/lib/ratings';
import { reportHref } from '@/lib/reports';
import { useSupabase } from '@/lib/supabase';
import { radius, spacing, typeScale, useTheme } from '@/theme/tokens';
import { reportError } from '@/lib/monitoring';

type Conversation = {
  listing_id: string;
  buyer_id: string;
  seller_id: string;
  listings: { title: string } | null;
  buyer: PublicProfile | null;
  seller: PublicProfile | null;
};

export default function ChatThread() {
  const supabase = useSupabase();
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = user?.id;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [text, setText] = useState('');
  const [alreadyRated, setAlreadyRated] = useState(false);
  // Bumped by "retry" to run the load effect again.
  const [reloadKey, setReloadKey] = useState(0);
  const focusedRef = useRef(false);

  const markRead = useCallback(() => {
    if (!supabase || !id) return;
    void supabase.rpc('mark_conversation_read', { p_conversation: id }).then(({ error }) => {
      if (error) reportError('Mark conversation read', error);
    });
  }, [supabase, id]);

  // Opening (or coming back to) the conversation reads what arrived meanwhile.
  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      markRead();
      return () => {
        focusedRef.current = false;
      };
    }, [markRead]),
  );

  useEffect(() => {
    if (!supabase || !userId || !id) return;
    let active = true;

    const load = async () => {
      setLoading(true);
      setLoadError(false);
      try {
        const [messagesResult, conversationResult, rated] = await Promise.all([
          supabase
            .from('messages')
            .select(MESSAGE_SELECT)
            .eq('conversation_id', id)
            .order('created_at', { ascending: true }),
          // Both participants' public profiles; RLS limits this to participants.
          supabase
            .from('conversations')
            .select(
              `listing_id, buyer_id, seller_id, listings (title),
               buyer:profiles!conversations_buyer_id_fkey (${PUBLIC_PROFILE_FIELDS}),
               seller:profiles!conversations_seller_id_fkey (${PUBLIC_PROFILE_FIELDS})`,
            )
            .eq('id', id)
            .maybeSingle(),
          hasRatedConversation(supabase, id, userId),
        ]);
        if (messagesResult.error) throw messagesResult.error;
        if (conversationResult.error) throw conversationResult.error;
        if (!active) return;
        setMessages(((messagesResult.data ?? []) as MessageRow[]).map(toChatMessage));
        setConversation(conversationResult.data as unknown as Conversation | null);
        setAlreadyRated(rated);
      } catch (err) {
        reportError('Load conversation', err);
        if (active) setLoadError(true);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();

    // supabase.channel() returns an existing channel with the same topic, and
    // removeChannel() only drops it after the server acknowledges. A remount
    // (React Strict Mode, or coming back to this chat) would otherwise get the
    // old, already subscribed channel and throw on .on(). A unique topic per
    // subscription avoids that; the filter below selects the messages.
    const filter = `conversation_id=eq.${id}`;
    const channel = supabase
      .channel(`conv:${id}:${Math.random().toString(36).slice(2)}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter },
        (payload) => {
          const row = payload.new as MessageRow;
          setMessages((prev) => mergeIncoming(prev, row, userId));
          // A message arriving while the chat is open is read straight away.
          if (row.sender_id !== userId && focusedRef.current) markRead();
        },
      )
      // The other person reading my messages (read_at is the only updatable column).
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'messages', filter },
        (payload) => {
          setMessages((prev) => applyReadUpdate(prev, payload.new as MessageRow));
        },
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [supabase, userId, id, reloadKey, markRead]);

  const deliver = async (tempId: string, body: string) => {
    if (!supabase || !userId) return;
    const { data, error } = await supabase
      .from('messages')
      .insert({ conversation_id: id, sender_id: userId, body })
      .select(MESSAGE_SELECT)
      .single();
    if (error || !data) {
      reportError('Send message', error);
      setMessages((prev) => setStatus(prev, tempId, 'failed', getRateLimit(error)));
      return;
    }
    setMessages((prev) => confirmSent(prev, tempId, data as MessageRow));
  };

  // Optimistic: the message shows at once and the field clears, so a double tap sends nothing.
  const send = () => {
    const body = text.trim();
    if (!body || !userId) return;
    const tempId = `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setMessages((prev) => [...prev, pendingMessage(tempId, userId, body)]);
    setText('');
    void deliver(tempId, body);
  };

  const retry = (message: ChatMessage) => {
    setMessages((prev) => setStatus(prev, message.id, 'sending'));
    void deliver(message.id, message.body);
  };

  if (loading) {
    return (
      <Screen title={t('chat.title')}>
        <LoadingState message={t('common.loading')} />
      </Screen>
    );
  }

  if (loadError || !conversation) {
    return (
      <Screen title={t('chat.title')}>
        <ErrorState
          title={t('chat.loadError')}
          actionLabel={t('common.retry')}
          onAction={() => setReloadKey((key) => key + 1)}
        />
      </Screen>
    );
  }

  const otherPerson = conversation.buyer_id === userId ? conversation.seller : conversation.buyer;
  const sentMessages = messages.filter((message) => message.status === 'sent');
  // Mirrors the ratings insert policy: both participants must have written.
  const rateState = alreadyRated
    ? 'rated'
    : canRateConversation(sentMessages, conversation.buyer_id, conversation.seller_id)
      ? 'available'
      : 'not-yet';

  const rate = async (rating: number, comment: string) => {
    if (!supabase || !userId || !otherPerson) return 'error' as const;
    const result = await submitRating(supabase, {
      reviewerId: userId,
      reviewedUserId: otherPerson.id,
      conversationId: id,
      listingId: conversation.listing_id,
      rating,
      comment,
    });
    if (result !== 'error') setAlreadyRated(true);
    return result;
  };

  const locale = i18n.resolvedLanguage || 'en';
  const now = new Date();
  const seenId = userId ? seenMessageId(messages, userId) : null;
  // Inverted list: newest first, so it opens at the bottom and stays there as messages arrive.
  const newestFirst = [...messages].reverse();

  const renderItem = ({ item, index }: { item: ChatMessage; index: number }) => {
    const older = newestFirst[index + 1];
    const startsDay = !older || !isSameDay(older.created_at, item.created_at);
    return (
      <View style={styles.item}>
        {startsDay ? (
          <View style={styles.dayRow}>
            <Text
              style={[styles.day, { color: colors.textSecondary, backgroundColor: colors.surface }]}
              accessibilityRole="header"
            >
              {formatDayLabel(item.created_at, now, locale, {
                today: t('chat.today'),
                yesterday: t('chat.yesterday'),
              })}
            </Text>
          </View>
        ) : null}
        <MessageBubble
          message={item}
          mine={item.sender_id === userId}
          timeLabel={formatMessageTime(item.created_at, locale)}
          seen={item.id === seenId}
          failedLabel={
            item.failedLimit
              ? t(
                  `chat.notSentLimit.${item.failedLimit}`,
                  rateLimitMessage(item.failedLimit).values,
                )
              : undefined
          }
          onRetry={() => retry(item)}
          onReport={
            item.sender_id !== userId && item.status === 'sent'
              ? () => router.push(reportHref({ type: 'message', id: item.id }) as any)
              : undefined
          }
        />
      </View>
    );
  };

  return (
    <Screen title={t('chat.title')}>
      <View style={styles.header}>
        <ChatHeader
          person={otherPerson}
          listingTitle={conversation.listings?.title}
          onOpenProfile={() => {
            if (otherPerson) router.push(`/user/${otherPerson.id}` as any);
          }}
          onOpenListing={() => router.push(`/listing/${conversation.listing_id}` as any)}
          onReport={
            otherPerson
              ? () => router.push(reportHref({ type: 'user', id: otherPerson.id }) as any)
              : undefined
          }
        />
        {otherPerson ? (
          <RateUserPanel
            name={otherPerson.display_name || t('common.unknown')}
            state={rateState}
            onSubmit={rate}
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
          renderItem={renderItem}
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
  item: { gap: spacing.two, paddingTop: spacing.two },
  dayRow: { alignItems: 'center', paddingVertical: spacing.one },
  day: {
    ...typeScale.caption,
    paddingHorizontal: spacing.three,
    paddingVertical: spacing.one,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  empty: { ...typeScale.bodySmall, textAlign: 'center', paddingHorizontal: spacing.four },
});
