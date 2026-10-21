import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  fetchChatThread,
  insertMessage,
  markConversationRead,
  subscribeToMessages,
  type Conversation,
} from '@/features/chat/api';
import {
  applyReadUpdate,
  confirmSent,
  mergeIncoming,
  pendingMessage,
  setStatus,
  type ChatMessage,
} from '@/lib/chat-thread';
import { reportError } from '@/lib/monitoring';
import { getRateLimit } from '@/lib/rate-limits';
import { useSupabase } from '@/lib/supabase';

/**
 * A conversation with live messages (Realtime), optimistic sending and read
 * receipts. Messages are local state: they change with every insert and update.
 */
export function useChatThread(conversationId: string | undefined, userId: string | undefined) {
  const supabase = useSupabase();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [alreadyRated, setAlreadyRated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  // Bumped by "retry" to run the load effect again.
  const [reloadKey, setReloadKey] = useState(0);
  const focusedRef = useRef(false);

  const markRead = useCallback(() => {
    if (supabase && conversationId) markConversationRead(supabase, conversationId);
  }, [supabase, conversationId]);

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
    if (!supabase || !userId || !conversationId) return;
    let active = true;
    setLoading(true);
    setLoadError(false);
    fetchChatThread(supabase, conversationId, userId)
      .then((data) => {
        if (!active) return;
        setMessages(data.messages);
        setConversation(data.conversation);
        setAlreadyRated(data.alreadyRated);
      })
      .catch((error) => {
        reportError('Load conversation', error);
        if (active) setLoadError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const unsubscribe = subscribeToMessages(supabase, conversationId, {
      onInsert: (row) => {
        setMessages((prev) => mergeIncoming(prev, row, userId));
        // A message arriving while the chat is open is read straight away.
        if (row.sender_id !== userId && focusedRef.current) markRead();
      },
      // The other person reading my messages.
      onUpdate: (row) => setMessages((prev) => applyReadUpdate(prev, row)),
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [supabase, userId, conversationId, reloadKey, markRead]);

  const deliver = async (tempId: string, body: string) => {
    if (!supabase || !userId || !conversationId) return;
    try {
      const row = await insertMessage(supabase, { conversationId, senderId: userId, body });
      setMessages((prev) => confirmSent(prev, tempId, row));
    } catch (error) {
      reportError('Send message', error);
      setMessages((prev) => setStatus(prev, tempId, 'failed', getRateLimit(error)));
    }
  };

  return {
    messages,
    conversation,
    alreadyRated,
    markRated: () => setAlreadyRated(true),
    loading,
    loadError,
    reload: () => setReloadKey((key) => key + 1),
    /** Optimistic: the message shows at once, so the field can clear before it is stored. */
    send: (body: string) => {
      if (!userId) return;
      const tempId = `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      setMessages((prev) => [...prev, pendingMessage(tempId, userId, body)]);
      void deliver(tempId, body);
    },
    retry: (message: ChatMessage) => {
      setMessages((prev) => setStatus(prev, message.id, 'sending'));
      void deliver(message.id, message.body);
    },
  };
}
