import { ZodError } from 'zod';

import { fetchFavoriteRows } from '@/features/favorites/api';
import { createFakeSupabase } from '@/test-utils/fake-supabase';

const listing = {
  id: 'l1',
  title: 'Kayak',
  price_cents: 25000,
  status: 'active',
  created_at: '2026-10-20T10:00:00Z',
  categories: { slug: 'boats-diving' },
  areas: { slug: 'hato' },
  listing_images: [],
};

describe('fetchFavoriteRows', () => {
  it('keeps rows whose listing is hidden (null) for the screen to drop', async () => {
    const fake = createFakeSupabase();
    fake.respond('favorites', {
      data: [
        { listing_id: 'l1', listings: listing },
        { listing_id: 'l2', listings: null },
      ],
    });
    const rows = await fetchFavoriteRows(fake.client as never, 'u1');
    expect(rows.map((row) => [row.listing_id, row.listings?.title ?? null])).toEqual([
      ['l1', 'Kayak'],
      ['l2', null],
    ]);
  });

  it('refuses rows that do not match the schema', async () => {
    const fake = createFakeSupabase();
    fake.respond('favorites', {
      data: [{ listing_id: 'l1', listings: { ...listing, status: 1 } }],
    });
    await expect(fetchFavoriteRows(fake.client as never, 'u1')).rejects.toBeInstanceOf(ZodError);
  });

  it('throws the database error', async () => {
    const fake = createFakeSupabase();
    const error = { message: 'offline' };
    fake.respond('favorites', { error });
    await expect(fetchFavoriteRows(fake.client as never, 'u1')).rejects.toBe(error);
  });
});
