import type { Conversation } from '@/features/chat/api';
import type { ChatMessage } from '@/lib/chat-thread';
import { canRateConversation, submitRating } from '@/lib/ratings';
import { useSupabase } from '@/lib/supabase';

type Options = {
  conversationId: string;
  conversation: Conversation | null;
  messages: readonly ChatMessage[];
  userId: string | undefined;
  otherPersonId: string | undefined;
  alreadyRated: boolean;
  onRated: () => void;
};

/** Whether the user can rate the other person in this conversation, and how. */
export function useConversationRating(options: Options) {
  const { conversationId, conversation, messages, userId, otherPersonId } = options;
  const supabase = useSupabase();
  const sentMessages = messages.filter((message) => message.status === 'sent');
  // Mirrors the ratings insert policy: both participants must have written.
  const state = options.alreadyRated
    ? ('rated' as const)
    : conversation &&
        canRateConversation(sentMessages, conversation.buyer_id, conversation.seller_id)
      ? ('available' as const)
      : ('not-yet' as const);

  const rate = async (rating: number, comment: string) => {
    if (!supabase || !userId || !otherPersonId || !conversation) return 'error' as const;
    const result = await submitRating(supabase, {
      reviewerId: userId,
      reviewedUserId: otherPersonId,
      conversationId,
      listingId: conversation.listing_id,
      rating,
      comment,
    });
    if (result !== 'error') options.onRated();
    return result;
  };

  return { state, rate };
}
