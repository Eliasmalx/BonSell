/** Public profile fields (profiles table); never phone or email. */
export type PublicProfile = {
  id: string;
  display_name: string | null;
  avatar_url?: string | null;
  area_id?: number | null;
  /** The profile's area, embedded by PUBLIC_PROFILE_FIELDS. */
  areas?: { slug: string } | null;
  created_at?: string | null;
  bio?: string | null;
  rating_avg?: number | string | null;
  rating_count?: number | null;
};

/** Select list for PublicProfile, reused by every query that shows a seller. */
export const PUBLIC_PROFILE_FIELDS =
  'id, display_name, avatar_url, area_id, areas (slug), created_at, bio, rating_avg, rating_count';
