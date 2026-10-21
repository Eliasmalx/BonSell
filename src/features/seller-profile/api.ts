import type { SupabaseClient } from '@supabase/supabase-js';

import { LISTING_CARD_COLUMNS, parseListingCards, type ListingCardData } from '@/lib/listing-cards';
import {
  PUBLIC_PROFILE_FIELDS,
  publicProfileSchema,
  type PublicProfile,
} from '@/lib/public-profile';
import { fetchReviews, type Review } from '@/lib/ratings';

export type SellerProfileData = {
  profile: PublicProfile;
  reviews: Review[];
  listings: ListingCardData[];
};

/**
 * A seller's public profile, latest reviews and active listings, or null when
 * the profile does not exist. Reviews and listings load in parallel.
 */
export async function fetchSellerProfile(
  supabase: SupabaseClient,
  userId: string,
): Promise<SellerProfileData | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select(PUBLIC_PROFILE_FIELDS)
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const profile = publicProfileSchema.parse(data);

  const [reviews, listingsResult] = await Promise.all([
    fetchReviews(supabase, userId),
    // RLS only exposes active listings to other users.
    supabase
      .from('listings')
      .select(LISTING_CARD_COLUMNS)
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: false }),
  ]);
  if (listingsResult.error) throw listingsResult.error;

  return { profile, reviews, listings: parseListingCards(listingsResult.data) };
}
