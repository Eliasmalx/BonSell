import { toFavoriteListings, type FavoriteRow } from '@/lib/favorites';

const getPublicUrl = (path: string) => `https://cdn.test/${path}`;

function row(overrides: Partial<NonNullable<FavoriteRow['listings']>> = {}): FavoriteRow {
  return {
    listing_id: overrides.id ?? 'l1',
    listings: {
      id: 'l1',
      title: 'Dive gear',
      price_cents: 12500,
      status: 'active',
      created_at: '2026-10-01T10:00:00Z',
      categories: { slug: 'sports' },
      areas: { slug: 'kralendijk' },
      listing_images: [],
      ...overrides,
    },
  };
}

describe('toFavoriteListings', () => {
  it('maps an active listing to a card item', () => {
    expect(toFavoriteListings([row()], getPublicUrl)).toEqual([
      {
        id: 'l1',
        title: 'Dive gear',
        priceCents: 12500,
        createdAt: '2026-10-01T10:00:00Z',
        categorySlug: 'sports',
        areaSlug: 'kralendijk',
        imageUrl: null,
      },
    ]);
  });

  it('uses the image with the lowest sort_order as the cover', () => {
    const [item] = toFavoriteListings(
      [
        row({
          listing_images: [
            { storage_path: 'second.jpg', sort_order: 1 },
            { storage_path: 'cover.jpg', sort_order: 0 },
          ],
        }),
      ],
      getPublicUrl,
    );
    expect(item.imageUrl).toBe('https://cdn.test/cover.jpg');
  });

  it('drops listings hidden by RLS or no longer active', () => {
    const hidden: FavoriteRow = { listing_id: 'gone', listings: null };
    const sold = row({ id: 'sold', status: 'sold' });
    const active = row({ id: 'active' });
    const items = toFavoriteListings([hidden, sold, active], getPublicUrl);
    expect(items.map((item) => item.id)).toEqual(['active']);
  });

  it('keeps the original order', () => {
    const items = toFavoriteListings([row({ id: 'b' }), row({ id: 'a' })], getPublicUrl);
    expect(items.map((item) => item.id)).toEqual(['b', 'a']);
  });
});
