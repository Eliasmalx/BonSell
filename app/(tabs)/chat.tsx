import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { ConversationRow } from '@/components/conversation-row';
import { Screen } from '@/components/screen';
import { SignInRequired } from '@/components/sign-in-required';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { useAuth } from '@/lib/auth-provider';
import {
  formatChatTime,
  toConversationItems,
  type ConversationItem,
  type ConversationRow as ConversationRowData,
} from '@/lib/conversations';
import { useSupabase } from '@/lib/supabase';
import { spacing, useTheme } from '@/theme/tokens';
import { reportError } from '@/lib/monitoring';

/** The signed-in user's conversations, newest activity first, kept live via Realtime. */
export default function ChatScreen() {
  const supabase = useSupabase();
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  // A failed reload keeps the list already shown; the error only replaces an empty list.
  const fetchConversations = useCallback(
    async (refresh = false) => {
      if (!supabase || !userId) return;
      if (refresh) setRefreshing(true);
      try {
        const { data, error: fetchError } = await supabase.rpc('get_my_conversations');
        if (fetchError) throw fetchError;
        setConversations(
          toConversationItems(
            (data ?? []) as ConversationRowData[],
            userId,
            (path) => supabase.storage.from('listing-images').getPublicUrl(path).data.publicUrl,
          ),
        );
        setError(false);
      } catch (err) {
        reportError('Fetch conversations', err);
        setError(true);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [supabase, userId],
  );

  // Tabs stay mounted: reload on every visit (e.g. after reading a conversation).
  useFocusEffect(
    useCallback(() => {
      void fetchConversations();
    }, [fetchConversations]),
  );

  // New messages bump conversations.last_message_at; new chats insert a row.
  // RLS limits the events to the user's own conversations.
  useEffect(() => {
    if (!supabase || !userId) return;
    // Unique topic per subscription: see app/chat/[id].tsx.
    const channel = supabase
      .channel(`inbox:${userId}:${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, () => {
        void fetchConversations();
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [fetchConversations, supabase, userId]);

  if (!supabase || !userId) {
    return <SignInRequired title={t('chat.title')} description={t('auth.signInToSeeChat')} />;
  }

  const now = new Date();
  const locale = i18n.resolvedLanguage || 'en';

  const renderItem = ({ item }: { item: ConversationItem }) => (
    <ConversationRow
      conversation={item}
      timeLabel={formatChatTime(item.activityAt, now, locale, t('chat.yesterday'))}
      onPress={() => router.push(`/chat/${item.id}` as any)}
    />
  );

  return (
    <Screen title={t('chat.title')}>
      {loading ? (
        <LoadingState message={t('common.loading')} />
      ) : error && conversations.length === 0 ? (
        <ErrorState
          title={t('chat.fetchError')}
          actionLabel={t('common.retry')}
          onAction={() => {
            setLoading(true);
            void fetchConversations();
          }}
        />
      ) : conversations.length === 0 ? (
        <EmptyState
          icon="chatbubbles-outline"
          title={t('chat.empty.title')}
          description={t('chat.empty.description')}
          actionLabel={t('common.browseListings')}
          onAction={() => router.navigate('/')}
        />
      ) : (
        <FlatList
          data={conversations}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          ItemSeparatorComponent={() => (
            <View style={[styles.separator, { backgroundColor: colors.border }]} />
          )}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void fetchConversations(true)}
            />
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
