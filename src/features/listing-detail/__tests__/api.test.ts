import { ZodError } from 'zod';

import { fetchListingDetail } from '@/features/listing-detail/api';
import { updateOwnListingStatus } from '@/lib/listing-status';
import { createFakeSupabase } from '@/test-utils/fake-supabase';

const row = {
  id: 'l1',
  user_id: 'u1',
  title: 'Kayak for sale',
  description: null,
  price_cents: 25000,
  status: 'active',
  condition: 'good',
  is_negotiable: true,
  views_count: 3,
  created_at: '2026-10-20T10:00:00Z',
  categories: { slug: 'boats-diving' },
  areas: { slug: 'kralendijk' },
  profiles: {
    id: 'u1',
    display_name: 'Ana',
    avatar_url: null,
    area_id: 1,
    areas: { slug: 'kralendijk' },
    created_at: '2026-01-01T00:00:00Z',
    bio: null,
    rating_avg: '4.50',
    rating_count: 2,
  },
};

describe('fetchListingDetail', () => {
  it('returns the listing and its photo paths in order', async () => {
    const fake = createFakeSupabase();
    fake.respond('listings', { data: row });
    fake.respond('listing_images', {
      data: [
        { storage_path: 'u1/l1/a.jpg', sort_order: 0 },
        { storage_path: 'u1/l1/b.jpg', sort_order: 1 },
      ],
    });
    const result = await fetchListingDetail(fake.client as never, 'l1');
    expect(result?.listing.title).toBe('Kayak for sale');
    expect(result?.listing.profiles?.rating_avg).toBe('4.50');
    expect(result?.imagePaths).toEqual(['u1/l1/a.jpg', 'u1/l1/b.jpg']);
  });

  it('returns null when the listing does not exist or is hidden', async () => {
    const fake = createFakeSupabase();
    fake.respond('listings', { data: null });
    await expect(fetchListingDetail(fake.client as never, 'gone')).resolves.toBeNull();
  });

  it('throws the database error', async () => {
    const fake = createFakeSupabase();
    const error = { message: 'offline' };
    fake.respond('listings', { error });
    await expect(fetchListingDetail(fake.client as never, 'l1')).rejects.toBe(error);
  });

  it('refuses a response that does not match the schema', async () => {
    const fake = createFakeSupabase();
    fake.respond('listings', { data: { ...row, price_cents: '250.00', status: 'archived' } });
    await expect(fetchListingDetail(fake.client as never, 'l1')).rejects.toBeInstanceOf(ZodError);
  });

  it('throws when the photos cannot be loaded', async () => {
    const fake = createFakeSupabase();
    fake.respond('listings', { data: row });
    const error = { message: 'timeout' };
    fake.respond('listing_images', { error });
    await expect(fetchListingDetail(fake.client as never, 'l1')).rejects.toBe(error);
  });
});

describe('updateOwnListingStatus', () => {
  it('throws when the database refuses the change', async () => {
    const fake = createFakeSupabase();
    const error = { message: 'new row violates row-level security policy' };
    fake.respond('listings', { error });
    await expect(
      updateOwnListingStatus(fake.client as never, { id: 'l1', userId: 'u1', status: 'sold' }),
    ).rejects.toBe(error);
  });

  it('resolves when the change is saved', async () => {
    const fake = createFakeSupabase();
    fake.respond('listings', { error: null });
    await expect(
      updateOwnListingStatus(fake.client as never, { id: 'l1', userId: 'u1', status: 'paused' }),
    ).resolves.toBeUndefined();
  });
});
