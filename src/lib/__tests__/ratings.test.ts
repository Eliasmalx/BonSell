import type { SupabaseClient } from '@supabase/supabase-js';

import { RATING_COMMENT_MAX, canRateConversation, submitRating } from '@/lib/ratings';

describe('canRateConversation', () => {
  it('needs a message from both participants', () => {
    expect(canRateConversation([], 'b', 's')).toBe(false);
    expect(canRateConversation([{ sender_id: 'b' }], 'b', 's')).toBe(false);
    expect(canRateConversation([{ sender_id: 's' }, { sender_id: 's' }], 'b', 's')).toBe(false);
    expect(canRateConversation([{ sender_id: 'b' }, { sender_id: 's' }], 'b', 's')).toBe(true);
  });
});

describe('submitRating', () => {
  const insertReturning = (error: unknown) => {
    const inserted: unknown[] = [];
    const client = {
      inserted,
      from: () => ({
        insert: async (row: unknown) => {
          inserted.push(row);
          return { error };
        },
      }),
    };
    return client as unknown as SupabaseClient & { inserted: any[] };
  };

  const input = {
    reviewerId: 'b',
    reviewedUserId: 's',
    conversationId: 'c1',
    listingId: 'l1',
    rating: 4,
    comment: '  Great seller  ',
  };

  it('stores a trimmed comment, or null when empty', async () => {
    const supabase = insertReturning(null);
    await expect(submitRating(supabase, input)).resolves.toBe('ok');
    await submitRating(supabase, { ...input, comment: '   ' });
    expect(supabase.inserted[0]).toEqual({
      reviewer_id: 'b',
      reviewed_user_id: 's',
      conversation_id: 'c1',
      listing_id: 'l1',
      rating: 4,
      comment: 'Great seller',
    });
    expect(supabase.inserted[1].comment).toBeNull();
  });

  it('never sends more than the allowed comment length', async () => {
    const supabase = insertReturning(null);
    await submitRating(supabase, { ...input, comment: 'a'.repeat(RATING_COMMENT_MAX + 20) });
    expect(supabase.inserted[0].comment).toHaveLength(RATING_COMMENT_MAX);
  });

  it('reports a second rating for the same chat as already rated', async () => {
    await expect(submitRating(insertReturning({ code: '23505' }), input)).resolves.toBe(
      'already-rated',
    );
    await expect(submitRating(insertReturning({ code: '42501' }), input)).resolves.toBe('error');
  });
});
