import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { useSellerContact } from '@/features/listing-detail/hooks/use-seller-contact';

// Like the real query builder, the request is only "sent" when `then` is called.
const mockSent: { fn: string; args: unknown }[] = [];
const mockClient = {
  rpc: (fn: string, args: unknown) => ({
    then: (resolve: (result: { data: null; error: null }) => unknown) => {
      mockSent.push({ fn, args });
      return Promise.resolve({ data: null, error: null }).then(resolve);
    },
  }),
};

jest.mock('@/lib/supabase', () => ({ useSupabase: () => mockClient }));
jest.mock('@/lib/listing-contact', () => ({ fetchSellerWhatsApp: async () => null }));

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const viewsSent = () => mockSent.filter((call) => call.fn === 'increment_listing_views');

describe('useSellerContact', () => {
  beforeEach(() => {
    mockSent.length = 0;
  });

  it('sends one view per visit for a signed-in visitor', async () => {
    const { rerender } = await renderHook(() => useSellerContact('listing-1', 'seller', 'buyer'), {
      wrapper,
    });
    await rerender({});
    expect(viewsSent()).toEqual([
      { fn: 'increment_listing_views', args: { p_listing: 'listing-1' } },
    ]);
  });

  it('does not count the seller or a signed-out visitor', async () => {
    await renderHook(() => useSellerContact('listing-1', 'seller', 'seller'), { wrapper });
    await renderHook(() => useSellerContact('listing-1', 'seller', undefined), { wrapper });
    expect(viewsSent()).toEqual([]);
  });
});
