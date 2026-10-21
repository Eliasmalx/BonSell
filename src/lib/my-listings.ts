import { coverImagePath } from '@/lib/listing-images';

/** Statuses an owner sees in "My listings" (`deleted` and `removed` listings are hidden). */
export type OwnListingStatus = 'active' | 'paused' | 'sold' | 'expired';

/** Statuses an owner can switch to directly. */
export type StatusChange = 'active' | 'paused' | 'sold';

export type OwnListingRow = {
  id: string;
  title: string;
  price_cents: number;
  status: string;
  created_at: string;
  listing_images: { storage_path: string; thumb_path?: string | null; sort_order: number }[] | null;
};

export type OwnListing = {
  id: string;
  title: string;
  priceCents: number;
  status: OwnListingStatus;
  createdAt: string;
  coverUrl: string | null;
};

const KNOWN: readonly string[] = ['active', 'paused', 'sold', 'expired'];

export function toOwnListings(
  rows: readonly OwnListingRow[],
  getPublicUrl: (storagePath: string) => string,
): OwnListing[] {
  return rows
    .filter((row) => KNOWN.includes(row.status))
    .map((row) => {
      const cover = coverImagePath(row.listing_images);
      return {
        id: String(row.id),
        title: row.title,
        priceCents: row.price_cents,
        status: row.status as OwnListingStatus,
        createdAt: row.created_at,
        coverUrl: cover ? getPublicUrl(cover) : null,
      };
    });
}

/**
 * Quick status actions per status: an active listing can be marked sold or
 * paused; anything else (paused, sold, expired, or a draft left by a failed
 * publish) can be put back online.
 */
export function statusActions(status: OwnListingStatus): StatusChange[] {
  return status === 'active' ? ['sold', 'paused'] : ['active'];
}
