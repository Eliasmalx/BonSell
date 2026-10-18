import { useTranslation } from 'react-i18next';
import { StyleSheet, FlatList, View, Text, Pressable, RefreshControl } from 'react-native';
import { useEffect, useState, useCallback } from 'react';
import { router } from 'expo-router';

import { Screen } from '@/components/screen';
import { EmptyState, LoadingState } from '@/components/states';
import { Spacing, Radius, Colors } from '@/constants/theme';
import { fontFamily } from '@/theme/tokens';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSupabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-provider';
import { SignInRequired } from '@/components/sign-in-required';

export default function ChatScreen() {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const { user } = useAuth();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;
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
    const run = async () => {
      await fetch();
    };
    void run();
  }, [fetch, supabase, user]);

  if (!supabase || !user) {
    return <SignInRequired title={t('chat.title')} description={t('auth.signInToSeeChat')} />;
  }

  const onRefresh = () => fetch(true);

  const renderItem = ({ item }: { item: any }) => {
    const other = user.id === item.buyer_id ? item.seller : item.buyer;
    return (
      <Pressable
          style={[styles.item, { backgroundColor: theme.backgroundElement, borderColor: theme.border, borderWidth: 1 }]}
          onPress={() => router.push(`/chat/${item.id}` as any)}
          accessibilityRole="button"
          accessibilityLabel={t('chat.accessibilityLabel', {
            user: other?.display_name || t('chat.unknownUser'),
            listing: item.listings?.title || t('chat.unknownListing'),
          })}
        >
          <View style={styles.info}>
            <Text style={[styles.title, { color: theme.text }]}>{item.listings?.title || t('chat.unknownListing')}</Text>
            <Text style={[styles.sub, { color: theme.textSecondary }]}>{other?.display_name || t('chat.unknownUser')}</Text>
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
  item: { borderRadius: Radius.lg, padding: Spacing.three },
  info: { gap: 4 },
  title: { fontFamily: fontFamily.semibold },
  sub: { fontFamily: fontFamily.regular },
});
