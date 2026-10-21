import { z } from 'zod';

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

/** Validates a profile selected with PUBLIC_PROFILE_FIELDS. */
export const publicProfileSchema = z.object({
  id: z.string(),
  display_name: z.string().nullable(),
  avatar_url: z.string().nullable().optional(),
  area_id: z.number().nullable().optional(),
  areas: z.object({ slug: z.string() }).nullable().optional(),
  created_at: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  // PostgREST returns numeric columns as strings.
  rating_avg: z.union([z.number(), z.string()]).nullable().optional(),
  rating_count: z.number().nullable().optional(),
}) satisfies z.ZodType<PublicProfile>;
