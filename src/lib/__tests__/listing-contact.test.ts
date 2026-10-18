import type { SupabaseClient } from '@supabase/supabase-js';

import {
  buildWhatsAppUrl,
  fetchSellerWhatsApp,
  findOrCreateConversation,
} from '@/lib/listing-contact';

type Result = { data: any; error: any };

/** Minimal fake of the query builder chain used by findOrCreateConversation. */
function fakeSupabase({ selects, insert }: { selects: Result[]; insert?: Result }) {
  const inserted: unknown[] = [];
  const queue = [...selects];
  const client = {
    inserted,
    from: () => {
      const chain: any = {
        select: () => chain,
        eq: () => chain,
        maybeSingle: async () => queue.shift(),
        insert: (row: unknown) => {
          inserted.push(row);
          return { select: () => ({ single: async () => insert }) };
        },
      };
      return chain;
    },
  };
  return client as unknown as SupabaseClient & { inserted: unknown[] };
}

const parties = { listingId: 'l1', buyerId: 'b1', sellerId: 's1' };

describe('findOrCreateConversation', () => {
  it('reuses an existing conversation', async () => {
    const supabase = fakeSupabase({ selects: [{ data: { id: 'c1' }, error: null }] });
    await expect(findOrCreateConversation(supabase, parties)).resolves.toBe('c1');
    expect(supabase.inserted).toHaveLength(0);
  });

  it('creates one when none exists', async () => {
    const supabase = fakeSupabase({
      selects: [{ data: null, error: null }],
      insert: { data: { id: 'c2' }, error: null },
    });
    await expect(findOrCreateConversation(supabase, parties)).resolves.toBe('c2');
    expect(supabase.inserted).toEqual([{ listing_id: 'l1', buyer_id: 'b1', seller_id: 's1' }]);
  });

  it('recovers when another request created it first', async () => {
    const supabase = fakeSupabase({
      selects: [
        { data: null, error: null },
        { data: { id: 'c3' }, error: null },
      ],
      insert: { data: null, error: { code: '23505' } },
    });
    await expect(findOrCreateConversation(supabase, parties)).resolves.toBe('c3');
  });

  it('throws other errors', async () => {
    const supabase = fakeSupabase({
      selects: [{ data: null, error: null }],
      insert: { data: null, error: { code: '42501', message: 'rls' } },
    });
    await expect(findOrCreateConversation(supabase, parties)).rejects.toEqual({
      code: '42501',
      message: 'rls',
    });
  });
});

describe('fetchSellerWhatsApp', () => {
  const rpcReturning = (result: Result) =>
    ({ rpc: async () => result }) as unknown as SupabaseClient;

  it('reads the first row of the RPC result set', async () => {
    const supabase = rpcReturning({
      data: [{ phone_e164: '+5997001234', whatsapp_number: null }],
      error: null,
    });
    await expect(fetchSellerWhatsApp(supabase, 'l1')).resolves.toBe('5997001234');
  });

  it('prefers the dedicated WhatsApp number', async () => {
    const supabase = rpcReturning({
      data: [{ phone_e164: '+5997001234', whatsapp_number: '+5997009999' }],
      error: null,
    });
    await expect(fetchSellerWhatsApp(supabase, 'l1')).resolves.toBe('5997009999');
  });

  it('returns null when the seller did not share a number', async () => {
    await expect(
      fetchSellerWhatsApp(rpcReturning({ data: [], error: null }), 'l1'),
    ).resolves.toBeNull();
    await expect(
      fetchSellerWhatsApp(rpcReturning({ data: null, error: { message: 'x' } }), 'l1'),
    ).resolves.toBeNull();
  });
});

describe('buildWhatsAppUrl', () => {
  it('encodes the prefilled message', () => {
    expect(buildWhatsAppUrl('5997001234', 'Hi! "Bike" & more')).toBe(
      'https://wa.me/5997001234?text=Hi!%20%22Bike%22%20%26%20more',
    );
  });
});
