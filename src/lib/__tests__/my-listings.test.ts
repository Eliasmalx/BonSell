import { statusActions, toOwnListings, type OwnListingRow } from '@/lib/my-listings';

const getPublicUrl = (path: string) => `https://cdn.test/${path}`;

function row(overrides: Partial<OwnListingRow> = {}): OwnListingRow {
  return {
    id: 'l1',
    title: 'Dive gear',
    price_cents: 12500,
    status: 'active',
    created_at: '2026-10-19T10:00:00Z',
    listing_images: [],
    ...overrides,
  };
}

describe('toOwnListings', () => {
  it('uses the image with the lowest sort_order as the cover', () => {
    const [item] = toOwnListings(
      [
        row({
          listing_images: [
            { storage_path: 'b.jpg', sort_order: 1 },
            { storage_path: 'a.jpg', sort_order: 0 },
          ],
        }),
      ],
      getPublicUrl,
    );
    expect(item.coverUrl).toBe('https://cdn.test/a.jpg');
  });

  it('maps the fields and has no cover without photos', () => {
    expect(toOwnListings([row()], getPublicUrl)).toEqual([
      {
        id: 'l1',
        title: 'Dive gear',
        priceCents: 12500,
        status: 'active',
        createdAt: '2026-10-19T10:00:00Z',
        coverUrl: null,
      },
    ]);
  });

  it('hides deleted and removed listings', () => {
    const items = toOwnListings(
      [
        row({ id: 'a' }),
        row({ id: 'r', status: 'removed' }),
        row({ id: 'd', status: 'deleted' }),
        row({ id: 'e', status: 'expired' }),
      ],
      getPublicUrl,
    );
    expect(items.map((item) => item.id)).toEqual(['a', 'e']);
  });
});

describe('statusActions', () => {
  it('lets an active listing be sold or paused', () => {
    expect(statusActions('active')).toEqual(['sold', 'paused']);
  });

  it('puts any other listing back online', () => {
    expect(statusActions('paused')).toEqual(['active']);
    expect(statusActions('sold')).toEqual(['active']);
    expect(statusActions('expired')).toEqual(['active']);
  });
});
