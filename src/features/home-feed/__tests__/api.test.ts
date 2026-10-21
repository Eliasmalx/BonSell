import { ZodError } from 'zod';

import { fetchHomeListingsPage, mergePages, PAGE_SIZE } from '@/features/home-feed/api';
import { emptyHomeFilters } from '@/lib/listing-search';
import { createFakeSupabase } from '@/test-utils/fake-supabase';

const row = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  title: `Listing ${id}`,
  price_cents: 1000,
  created_at: '2026-10-20T10:00:00Z',
  categories: { slug: 'vehicles' },
  areas: { slug: 'hato' },
  listing_images: [
    { storage_path: `u/${id}/b.jpg`, thumb_path: null, sort_order: 1 },
    { storage_path: `u/${id}/a.jpg`, thumb_path: `u/${id}/a_thumb.jpg`, sort_order: 0 },
  ],
  ...overrides,
});

describe('fetchHomeListingsPage', () => {
  it('maps rows to cards with the cover thumbnail', async () => {
    const fake = createFakeSupabase();
    fake.respond('listings', { data: [row('l1'), row('l2', { listing_images: [] })] });
    const page = await fetchHomeListingsPage(fake.client as never, emptyHomeFilters, 0);
    expect(page.items).toEqual([
      {
        id: 'l1',
        title: 'Listing l1',
        priceCents: 1000,
        createdAt: '2026-10-20T10:00:00Z',
        categorySlug: 'vehicles',
        areaSlug: 'hato',
        coverPath: 'u/l1/a_thumb.jpg',
      },
      expect.objectContaining({ id: 'l2', coverPath: undefined }),
    ]);
    expect(page.hasMore).toBe(false);
  });

  it('has more when the page is full', async () => {
    const fake = createFakeSupabase();
    fake.respond('listings', {
      data: Array.from({ length: PAGE_SIZE }, (_, i) => row(`l${i}`)),
    });
    const page = await fetchHomeListingsPage(
      fake.client as never,
      {
        ...emptyHomeFilters,
        q: 'kayak',
        category: 'boats-diving',
        area: 'hato',
        min: '10',
        max: '90',
      },
      1,
    );
    expect(page.hasMore).toBe(true);
  });

  it('throws the database error', async () => {
    const fake = createFakeSupabase();
    const error = { message: 'offline' };
    fake.respond('listings', { error });
    await expect(fetchHomeListingsPage(fake.client as never, emptyHomeFilters, 0)).rejects.toBe(
      error,
    );
  });

  it('refuses rows that do not match the schema', async () => {
    const fake = createFakeSupabase();
    fake.respond('listings', { data: [row('l1', { price_cents: 'free' })] });
    await expect(
      fetchHomeListingsPage(fake.client as never, emptyHomeFilters, 0),
    ).rejects.toBeInstanceOf(ZodError);
  });
});

describe('mergePages', () => {
  it('keeps the order and drops a listing that shifted to the next page', () => {
    const card = (id: string) => ({ id, title: id, priceCents: 0, createdAt: '' });
    expect(
      mergePages([
        { items: [card('a'), card('b')], hasMore: true },
        { items: [card('b'), card('c')], hasMore: false },
      ]).map((item) => item.id),
    ).toEqual(['a', 'b', 'c']);
  });
});
