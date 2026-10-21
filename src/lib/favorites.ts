import { coverImagePath } from '@/lib/listing-images';

/** Columns selected for the favorites screen (favorites → listings join). */
export const FAVORITE_LISTING_SELECT = `
  listing_id,
  created_at,
  listings:listing_id (
    id, title, price_cents, status, created_at,
    categories (slug),
    areas (slug),
    listing_images (storage_path, thumb_path, sort_order)
  )
`;

type FavoriteListingRow = {
  id: string;
  title: string;
  price_cents: number;
  status: string;
  created_at: string;
  categories: { slug: string } | null;
  areas: { slug: string } | null;
  listing_images: { storage_path: string; thumb_path?: string | null; sort_order: number }[] | null;
};

export type FavoriteRow = {
  listing_id: string;
  listings: FavoriteListingRow | null;
};

export type FavoriteListing = {
  id: string;
  title: string;
  priceCents: number;
  createdAt: string;
  categorySlug?: string;
  areaSlug?: string;
  imageUrl: string | null;
};

/**
 * Turns favorite rows into cards. Listings that are no longer active are
 * dropped: RLS hides other users' inactive listings, so they arrive as null.
 * The cover is the image with the lowest sort_order (its thumbnail when it has one).
 */
export function toFavoriteListings(
  rows: readonly FavoriteRow[],
  getPublicUrl: (storagePath: string) => string,
): FavoriteListing[] {
  return rows.flatMap((row) => {
    const listing = row.listings;
    if (!listing || listing.status !== 'active') return [];
    const cover = coverImagePath(listing.listing_images);
    return [
      {
        id: String(listing.id),
        title: listing.title,
        priceCents: listing.price_cents,
        createdAt: listing.created_at,
        categorySlug: listing.categories?.slug,
        areaSlug: listing.areas?.slug,
        imageUrl: cover ? getPublicUrl(cover) : null,
      },
    ];
  });
}
