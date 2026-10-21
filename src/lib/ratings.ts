import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

import { reportError } from '@/lib/monitoring';

/** ratings.comment CHECK constraint (20261009101300_ratings.sql). */
export const RATING_COMMENT_MAX = 500;

/** Postgres unique_violation: one rating per reviewer per conversation. */
const UNIQUE_VIOLATION = '23505';

/**
 * Mirrors the ratings insert policy (20261018130000): you can rate the other
 * participant once both of you have written in the conversation.
 */
export function canRateConversation(
  messages: readonly { sender_id: string }[],
  buyerId: string,
  sellerId: string,
): boolean {
  return (
    messages.some((message) => message.sender_id === buyerId) &&
    messages.some((message) => message.sender_id === sellerId)
  );
}

/** Whether `reviewerId` already rated someone in this conversation. */
export async function hasRatedConversation(
  supabase: SupabaseClient,
  conversationId: string,
  reviewerId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from('ratings')
    .select('id')
    .eq('conversation_id', conversationId)
    .eq('reviewer_id', reviewerId)
    .maybeSingle();
  return Boolean(data);
}

export type SubmitRatingInput = {
  reviewerId: string;
  reviewedUserId: string;
  conversationId: string;
  listingId?: string | null;
  rating: number;
  comment: string;
};

export type SubmitRatingResult = 'ok' | 'already-rated' | 'error';

export async function submitRating(
  supabase: SupabaseClient,
  input: SubmitRatingInput,
): Promise<SubmitRatingResult> {
  const comment = input.comment.trim();
  const { error } = await supabase.from('ratings').insert({
    reviewer_id: input.reviewerId,
    reviewed_user_id: input.reviewedUserId,
    conversation_id: input.conversationId,
    listing_id: input.listingId ?? null,
    rating: input.rating,
    comment: comment ? comment.slice(0, RATING_COMMENT_MAX) : null,
  });
  if (!error) return 'ok';
  return error.code === UNIQUE_VIOLATION ? 'already-rated' : 'error';
}

const reviewSchema = z.object({
  id: z.string(),
  rating: z.number(),
  comment: z.string().nullable(),
  created_at: z.string(),
  reviewer: z
    .object({
      id: z.string(),
      display_name: z.string().nullable(),
      avatar_url: z.string().nullable(),
    })
    .nullable(),
});

export type Review = z.infer<typeof reviewSchema>;

/** Latest reviews of a user (ratings are publicly readable). */
export async function fetchReviews(
  supabase: SupabaseClient,
  userId: string,
  limit = 5,
): Promise<Review[]> {
  const { data, error } = await supabase
    .from('ratings')
    .select(
      'id, rating, comment, created_at, reviewer:profiles!ratings_reviewer_id_fkey (id, display_name, avatar_url)',
    )
    .eq('reviewed_user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  // Reviews are secondary on the profile: unexpected data hides them instead of failing.
  const reviews = z.array(reviewSchema).safeParse(data);
  if (!reviews.success) {
    reportError('Parse reviews', reviews.error);
    return [];
  }
  return reviews.data;
}
