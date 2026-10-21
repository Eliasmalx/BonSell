import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { fetchSellerWhatsApp } from '@/lib/listing-contact';
import { useSupabase } from '@/lib/supabase';

/**
 * For a signed-in visitor who is not the seller: counts one view per visit of
 * the screen and returns the seller's WhatsApp digits when they share them
 * (null hides the button). The RPCs enforce the same rules.
 */
export function useSellerContact(
  listingId: string | undefined,
  sellerId: string | undefined,
  viewerId: string | undefined,
): string | null {
  const supabase = useSupabase();
  const isVisitor = Boolean(supabase && listingId && sellerId && viewerId && viewerId !== sellerId);

  // One view per visit (not per refocus); anon cannot call the RPC and the
  // database ignores the owner too.
  const countedViewFor = useRef<string | null>(null);
  useEffect(() => {
    if (!isVisitor || countedViewFor.current === listingId) return;
    countedViewFor.current = listingId!;
    void supabase!.rpc('increment_listing_views', { p_listing: listingId });
  }, [isVisitor, supabase, listingId]);

  const { data } = useQuery({
    // Keyed by viewer too: another account may not see the number.
    queryKey: ['seller-contact', listingId, viewerId],
    enabled: isVisitor,
    queryFn: () => fetchSellerWhatsApp(supabase!, listingId!),
  });

  return isVisitor ? (data ?? null) : null;
}
