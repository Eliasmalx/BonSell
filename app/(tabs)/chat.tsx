import { useTranslation } from 'react-i18next';
import { StyleSheet, FlatList, View, Text, Pressable, RefreshControl } from 'react-native';
import { useEffect, useState, useCallback } from 'react';
import { router } from 'expo-router';

import { Screen } from '@/components/screen';
import { LoadingState } from '@/components/states';
import { EmptyState } from '@/components/states';
import { Spacing, Radius } from '@/constants/theme';
import { useSupabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-provider';
import { SignInRequired } from '@/components/sign-in-required';

export default function ChatScreen() {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const { user } = useAuth();
  const [convs, setConvs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetch = useCallback(async (isRefresh = false) => {
    if (!supabase || !user) return;
    if (!isRefresh) setLoading(true);
    if (isRefresh) setRefreshing(true);

    const { data, error } = await supabase
      .from('conversations')
      .select('id, listing_id, buyer_id, seller_id, last_message_at, listings (title), buyer:buyer_id (display_name), seller:seller_id (display_name)')
      .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
      .order('last_message_at', { ascending: false, nullsFirst: false });
    if (!error && data) setConvs(data);
    setLoading(false);
    setRefreshing(false);
  }, [supabase, user]);

  useEffect(() => {
    if (!supabase || !user) return;
    fetch();
  }, [fetch, supabase, user]);

  if (!supabase || !user) {
    return <SignInRequired title={t('chat.title')} description={t('auth.signInToSeeChat')} />;
  }

  const onRefresh = () => fetch(true);

  const renderItem = ({ item }: { item: any }) => {
    const other = user.id === item.buyer_id ? item.seller : item.buyer;
    return (
      <Pressable
        style={styles.item}
        onPress={() => router.push(`/chat/${item.id}` as any)}
        accessibilityRole="button"
        accessibilityLabel={`Chat with ${other?.display_name || 'user'} about ${item.listings?.title || ''}`}
      >
        <View style={styles.info}>
          <Text style={styles.title}>{item.listings?.title || 'Chat'}</Text>
          <Text style={styles.sub}>{other?.display_name || 'User'}</Text>
        </View>
      </Pressable>
    );
  };

  if (loading) {
    return <Screen title={t('chat.title')}><LoadingState message={t('common.loading')} /></Screen>;
  }

  return (
    <Screen title={t('chat.title')}>
      {convs.length === 0 ? (
        <EmptyState icon="chatbubbles-outline" title={t('chat.empty.title')} description={t('chat.empty.description')} />
      ) : (
        <FlatList
          data={convs}
          renderItem={renderItem}
          keyExtractor={(i) => i.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: Spacing.four, gap: Spacing.two },
  item: { borderRadius: Radius.md, backgroundColor: '#fff', padding: Spacing.three },
  info: { gap: 4 },
  title: { fontWeight: '600' },
  sub: { color: '#666' },
});