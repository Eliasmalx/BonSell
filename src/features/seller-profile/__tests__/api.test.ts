import { ZodError } from 'zod';

import { fetchSellerProfile } from '@/features/seller-profile/api';
import { createFakeSupabase } from '@/test-utils/fake-supabase';

jest.mock('@/lib/monitoring', () => ({ reportError: jest.fn() }));

const profile = {
  id: 's1',
  display_name: 'Sol',
  avatar_url: null,
  area_id: 2,
  areas: { slug: 'rincon' },
  created_at: '2026-01-01T00:00:00Z',
  bio: 'Diving gear',
  rating_avg: '5.00',
  rating_count: 1,
};

const card = {
  id: 'l1',
  title: 'Fins',
  price_cents: 4000,
  created_at: '2026-10-20T10:00:00Z',
  categories: { slug: 'boats-diving' },
  areas: { slug: 'rincon' },
  listing_images: [{ storage_path: 's1/l1/a.jpg', thumb_path: 's1/l1/a_thumb.jpg', sort_order: 0 }],
};

const review = {
  id: 'r1',
  rating: 5,
  comment: 'Great',
  created_at: '2026-10-19T10:00:00Z',
  reviewer: { id: 'b1', display_name: 'Ben', avatar_url: null },
};

describe('fetchSellerProfile', () => {
  it('returns the profile, reviews and listing cards', async () => {
    const fake = createFakeSupabase();
    fake.respond('profiles', { data: profile });
    fake.respond('ratings', { data: [review] });
    fake.respond('listings', { data: [card] });
    const seller = await fetchSellerProfile(fake.client as never, 's1');
    expect(seller?.profile.bio).toBe('Diving gear');
    expect(seller?.reviews).toEqual([review]);
    expect(seller?.listings).toEqual([
      expect.objectContaining({ id: 'l1', priceCents: 4000, coverPath: 's1/l1/a_thumb.jpg' }),
    ]);
  });

  it('returns null when the profile does not exist', async () => {
    const fake = createFakeSupabase();
    fake.respond('profiles', { data: null });
    await expect(fetchSellerProfile(fake.client as never, 'gone')).resolves.toBeNull();
  });

  it('hides malformed reviews instead of failing the profile', async () => {
    const fake = createFakeSupabase();
    fake.respond('profiles', { data: profile });
    fake.respond('ratings', { data: [{ ...review, rating: 'five' }] });
    fake.respond('listings', { data: [] });
    const seller = await fetchSellerProfile(fake.client as never, 's1');
    expect(seller?.reviews).toEqual([]);
  });

  it('refuses listings that do not match the schema', async () => {
    const fake = createFakeSupabase();
    fake.respond('profiles', { data: profile });
    fake.respond('ratings', { data: [] });
    fake.respond('listings', { data: [{ ...card, title: null }] });
    await expect(fetchSellerProfile(fake.client as never, 's1')).rejects.toBeInstanceOf(ZodError);
  });

  it('throws when the listings cannot be loaded', async () => {
    const fake = createFakeSupabase();
    const error = { message: 'offline' };
    fake.respond('profiles', { data: profile });
    fake.respond('ratings', { data: [] });
    fake.respond('listings', { error });
    await expect(fetchSellerProfile(fake.client as never, 's1')).rejects.toBe(error);
  });
});
