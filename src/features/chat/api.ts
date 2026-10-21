import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

import {
  MESSAGE_SELECT,
  toChatMessage,
  type ChatMessage,
  type MessageRow,
} from '@/lib/chat-thread';
import { PUBLIC_PROFILE_FIELDS, publicProfileSchema } from '@/lib/public-profile';
import { reportError } from '@/lib/monitoring';
import { hasRatedConversation } from '@/lib/ratings';

export const messageRowSchema = z.object({
  id: z.string(),
  sender_id: z.string(),
  body: z.string(),
  created_at: z.string(),
  read_at: z.string().nullable(),
}) satisfies z.ZodType<MessageRow>;

const conversationSchema = z.object({
  listing_id: z.string(),
  buyer_id: z.string(),
  seller_id: z.string(),
  listings: z.object({ title: z.string() }).nullable(),
  buyer: publicProfileSchema.nullable(),
  seller: publicProfileSchema.nullable(),
});

export type Conversation = z.infer<typeof conversationSchema>;

export type ChatThreadData = {
  /** Null when the conversation does not exist or the user is not part of it. */
  conversation: Conversation | null;
  messages: ChatMessage[];
  alreadyRated: boolean;
};

/** Everything the thread shows, validated. Throws on a network or schema error. */
export async function fetchChatThread(
  supabase: SupabaseClient,
  conversationId: string,
  userId: string,
): Promise<ChatThreadData> {
  const [messagesResult, conversationResult, alreadyRated] = await Promise.all([
    supabase
      .from('messages')
      .select(MESSAGE_SELECT)
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true }),
    // Both participants' public profiles; RLS limits this to participants.
    supabase
      .from('conversations')
      .select(
        `listing_id, buyer_id, seller_id, listings (title),
         buyer:profiles!conversations_buyer_id_fkey (${PUBLIC_PROFILE_FIELDS}),
         seller:profiles!conversations_seller_id_fkey (${PUBLIC_PROFILE_FIELDS})`,
      )
      .eq('id', conversationId)
      .maybeSingle(),
    hasRatedConversation(supabase, conversationId, userId),
  ]);
  if (messagesResult.error) throw messagesResult.error;
  if (conversationResult.error) throw conversationResult.error;

  return {
    conversation: conversationResult.data
      ? conversationSchema.parse(conversationResult.data)
      : null,
    messages: z
      .array(messageRowSchema)
      .parse(messagesResult.data ?? [])
      .map(toChatMessage),
    alreadyRated,
  };
}

/** Sends a message and returns it as stored. Throws the database error (e.g. a rate limit). */
export async function insertMessage(
  supabase: SupabaseClient,
  input: { conversationId: string; senderId: string; body: string },
): Promise<MessageRow> {
  const { data, error } = await supabase
    .from('messages')
    .insert({ conversation_id: input.conversationId, sender_id: input.senderId, body: input.body })
    .select(MESSAGE_SELECT)
    .single();
  if (error) throw error;
  return messageRowSchema.parse(data);
}

/** Marks the other person's messages as read (best effort: a failure is only reported). */
export function markConversationRead(supabase: SupabaseClient, conversationId: string): void {
  void supabase
    .rpc('mark_conversation_read', { p_conversation: conversationId })
    .then(({ error }) => {
      if (error) reportError('Mark conversation read', error);
    });
}

/**
 * Live inserts and read receipts (read_at is the only updatable column) of a
 * conversation's messages, validated. Returns the function that unsubscribes.
 */
export function subscribeToMessages(
  supabase: SupabaseClient,
  conversationId: string,
  handlers: { onInsert: (row: MessageRow) => void; onUpdate: (row: MessageRow) => void },
): () => void {
  const parse = (value: unknown) => {
    const row = messageRowSchema.safeParse(value);
    if (!row.success) reportError('Realtime message', row.error);
    return row.success ? row.data : null;
  };
  // supabase.channel() returns an existing channel with the same topic, and
  // removeChannel() only drops it after the server acknowledges. A remount
  // (React Strict Mode, or coming back to this chat) would otherwise get the
  // old, already subscribed channel and throw on .on(). A unique topic per
  // subscription avoids that; the filter selects the messages.
  const filter = `conversation_id=eq.${conversationId}`;
  const changes = { schema: 'public', table: 'messages', filter } as const;
  const channel = supabase
    .channel(`conv:${conversationId}:${Math.random().toString(36).slice(2)}`)
    .on('postgres_changes', { event: 'INSERT', ...changes }, (payload) => {
      const row = parse(payload.new);
      if (row) handlers.onInsert(row);
    })
    .on('postgres_changes', { event: 'UPDATE', ...changes }, (payload) => {
      const row = parse(payload.new);
      if (row) handlers.onUpdate(row);
    })
    .subscribe();
  return () => void supabase.removeChannel(channel);
}
