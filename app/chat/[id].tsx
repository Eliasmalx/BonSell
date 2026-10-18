import { useTranslation } from 'react-i18next';
import { StyleSheet, FlatList, Text, View, KeyboardAvoidingView, Platform } from 'react-native';
import { useEffect, useState, useRef } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { RealtimeChannel } from '@supabase/supabase-js';

import { Screen } from '@/components/screen';
import { LoadingState } from '@/components/states';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedButton } from '@/components/themed-button';
import { Colors, Spacing, Radius } from '@/constants/theme';
import { fontFamily } from '@/theme/tokens';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSupabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-provider';

export default function ChatThread() {
  const supabase = useSupabase();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useColorScheme() === 'dark' ? Colors.dark : Colors.light;
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!supabase || !user || !id) return;
    const load = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('messages')
        .select('id, sender_id, body, created_at')
        .eq('conversation_id', id)
        .order('created_at', { ascending: true });
      if (!error && data) setMessages(data);
      setLoading(false);
    };
    load();

    const channel = supabase
      .channel(`conv:${id}`)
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
  }, [supabase, user, id]);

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

  return (
    <Screen title={t('chat.title')}>
      {loading ? (
        <LoadingState message={t('common.loading')} />
      ) : (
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
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { padding: Spacing.four, gap: Spacing.two },
  msg: { maxWidth: '80%', borderRadius: Radius.md, padding: Spacing.two },
  mine: { alignSelf: 'flex-end' },
  their: { alignSelf: 'flex-start' },
  body: { fontFamily: fontFamily.regular },
  inputRow: { flexDirection: 'row', padding: Spacing.two, gap: Spacing.two },
  input: { flex: 1 },
});
