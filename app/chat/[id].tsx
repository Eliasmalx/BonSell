import { useTranslation } from 'react-i18next';
import { StyleSheet, FlatList, Text, View, KeyboardAvoidingView, Platform } from 'react-native';
import { useEffect, useState, useRef } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { RealtimeChannel } from '@supabase/supabase-js';

import { ChatHeader } from '@/components/chat-header';
import { RateUserPanel } from '@/components/rate-user-panel';
import { Screen } from '@/components/screen';
import { PUBLIC_PROFILE_FIELDS, type PublicProfile } from '@/components/seller-summary';
import { LoadingState } from '@/components/states';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedButton } from '@/components/themed-button';
import { Colors, Spacing, Radius } from '@/constants/theme';
import { fontFamily } from '@/theme/tokens';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSupabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-provider';
import { canRateConversation, hasRatedConversation, submitRating } from '@/lib/ratings';

export default function ChatThread() {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [conversation, setConversation] = useState<{
    listing_id: string;
    buyer_id: string;
    seller_id: string;
    listings: { title: string } | null;
    buyer: PublicProfile | null;
    seller: PublicProfile | null;
  } | null>(null);
  const [alreadyRated, setAlreadyRated] = useState(false);
  const channelRef = useRef<RealtimeChannel | null>(null);

  const userId = user?.id;

  useEffect(() => {
    if (!supabase || !userId || !id) return;
    const load = async () => {
      setLoading(true);
      const [messagesResult, conversationResult] = await Promise.all([
        supabase
          .from('messages')
          .select('id, sender_id, body, created_at')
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
      ]);
      if (!messagesResult.error && messagesResult.data) setMessages(messagesResult.data);
      if (!conversationResult.error && conversationResult.data) {
        setConversation(conversationResult.data as any);
      }
      setAlreadyRated(await hasRatedConversation(supabase, id, userId));
      setLoading(false);
    };
    load();

    // supabase.channel() returns an existing channel with the same topic, and
    // removeChannel() only drops it after the server acknowledges. A remount
    // (React Strict Mode, or coming back to this chat) would otherwise get the
    // old, already subscribed channel and throw on .on(). A unique topic per
    // subscription avoids that; the filter below selects the messages.
    const channel = supabase
      .channel(`conv:${id}:${Math.random().toString(36).slice(2)}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${id}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new]);
        },
      )
      .subscribe();
    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, userId, id]);

  const send = async () => {
    if (!text.trim() || !supabase || !user) return;
    await supabase
      .from('messages')
      .insert({ conversation_id: id, sender_id: user.id, body: text.trim() });
    setText('');
  };

  const renderItem = ({ item }: { item: any }) => {
    const mine = item.sender_id === user?.id;
    return (
      <View
        style={[
          styles.msg,
          mine
            ? [styles.mine, { backgroundColor: theme.primary }]
            : [styles.their, { backgroundColor: theme.backgroundElement }],
        ]}
      >
        <Text style={[styles.body, { color: mine ? theme.primaryContrast : theme.text }]}>
          {item.body}
        </Text>
      </View>
    );
  };

  const otherPerson = conversation
    ? conversation.buyer_id === user?.id
      ? conversation.seller
      : conversation.buyer
    : null;
  // Mirrors the ratings insert policy: both participants must have written.
  const rateState = alreadyRated
    ? 'rated'
    : conversation && canRateConversation(messages, conversation.buyer_id, conversation.seller_id)
      ? 'available'
      : 'not-yet';

  const rate = async (rating: number, comment: string) => {
    if (!supabase || !user || !conversation || !otherPerson) return 'error' as const;
    const result = await submitRating(supabase, {
      reviewerId: user.id,
      reviewedUserId: otherPerson.id,
      conversationId: id,
      listingId: conversation.listing_id,
      rating,
      comment,
    });
    if (result !== 'error') setAlreadyRated(true);
    return result;
  };

  return (
    <Screen title={t('chat.title')}>
      {loading ? (
        <LoadingState message={t('common.loading')} />
      ) : (
        <>
        {conversation ? (
          <View style={styles.header}>
            <ChatHeader
              person={otherPerson}
              listingTitle={conversation.listings?.title}
              onOpenProfile={() => {
                if (otherPerson) router.push(`/user/${otherPerson.id}` as any);
              }}
              onOpenListing={() => router.push(`/listing/${conversation.listing_id}` as any)}
            />
            {otherPerson ? (
              <RateUserPanel
                name={otherPerson.display_name || t('common.unknown')}
                state={rateState}
                onSubmit={rate}
              />
            ) : null}
          </View>
        ) : null}
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <FlatList
            data={messages}
            renderItem={renderItem}
            keyExtractor={(i) => i.id}
            contentContainerStyle={styles.list}
          />
          <View style={styles.inputRow}>
            <ThemedTextInput
              value={text}
              onChangeText={setText}
              placeholder={t('chat.typeMessage')}
              style={styles.input}
            />
            <ThemedButton title={t('chat.send')} onPress={send} />
          </View>
        </KeyboardAvoidingView>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { gap: Spacing.two, paddingBottom: Spacing.two },
  list: { padding: Spacing.four, gap: Spacing.two },
  msg: { maxWidth: '80%', borderRadius: Radius.md, padding: Spacing.two },
  mine: { alignSelf: 'flex-end' },
  their: { alignSelf: 'flex-start' },
  body: { fontFamily: fontFamily.regular },
  inputRow: { flexDirection: 'row', padding: Spacing.two, gap: Spacing.two },
  input: { flex: 1 },
});
