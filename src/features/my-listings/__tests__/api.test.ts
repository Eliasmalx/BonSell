import { ZodError } from 'zod';

import { fetchOwnListingRows } from '@/features/my-listings/api';
import { updateOwnListingStatus } from '@/lib/listing-status';
import { createFakeSupabase } from '@/test-utils/fake-supabase';

const row = {
  id: 'l1',
  title: 'Kayak',
  price_cents: 25000,
  status: 'paused',
  created_at: '2026-10-20T10:00:00Z',
  listing_images: [],
};

describe('fetchOwnListingRows', () => {
  it('returns the validated rows', async () => {
    const fake = createFakeSupabase();
    fake.respond('listings', { data: [row] });
    await expect(fetchOwnListingRows(fake.client as never, 'u1')).resolves.toEqual([row]);
  });

  it('refuses rows that do not match the schema', async () => {
    const fake = createFakeSupabase();
    fake.respond('listings', { data: [{ ...row, price_cents: null }] });
    await expect(fetchOwnListingRows(fake.client as never, 'u1')).rejects.toBeInstanceOf(ZodError);
  });

  it('throws the database error', async () => {
    const fake = createFakeSupabase();
    const error = { message: 'offline' };
    fake.respond('listings', { error });
    await expect(fetchOwnListingRows(fake.client as never, 'u1')).rejects.toBe(error);
  });
});

describe('updateOwnListingStatus', () => {
  it('can soft-delete the listing', async () => {
    const fake = createFakeSupabase();
    fake.respond('listings', { error: null });
    await expect(
      updateOwnListingStatus(fake.client as never, { id: 'l1', userId: 'u1', status: 'deleted' }),
    ).resolves.toBeUndefined();
  });
});
