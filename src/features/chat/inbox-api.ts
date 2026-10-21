import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

import type { ConversationRow } from '@/lib/conversations';

const conversationRowSchema = z.object({
  id: z.string(),
  listing_id: z.string(),
  listing_title: z.string().nullable(),
  listing_status: z.string().nullable(),
  listing_image_path: z.string().nullable(),
  other_user_id: z.string().nullable(),
  other_display_name: z.string().nullable(),
  other_avatar_url: z.string().nullable(),
  last_message_body: z.string().nullable(),
  last_message_sender_id: z.string().nullable(),
  last_message_at: z.string().nullable(),
  unread_count: z.number(),
  created_at: z.string(),
}) satisfies z.ZodType<ConversationRow>;

/** The user's conversations, newest activity first (get_my_conversations), validated. */
export async function fetchInbox(supabase: SupabaseClient): Promise<ConversationRow[]> {
  const { data, error } = await supabase.rpc('get_my_conversations');
  if (error) throw error;
  return z.array(conversationRowSchema).parse(data ?? []);
}

/**
 * Calls `onChange` when one of the user's conversations changes: new messages
 * bump last_message_at and new chats insert a row (RLS limits the events to the
 * user's own conversations). Returns the function that unsubscribes.
 */
export function subscribeToInbox(
  supabase: SupabaseClient,
  userId: string,
  onChange: () => void,
): () => void {
  // Unique topic per subscription (see subscribeToMessages in api.ts).
  const channel = supabase
    .channel(`inbox:${userId}:${Math.random().toString(36).slice(2)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, onChange)
    .subscribe();
  return () => void supabase.removeChannel(channel);
}
