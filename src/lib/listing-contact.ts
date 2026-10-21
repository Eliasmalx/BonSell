import type { SupabaseClient } from '@supabase/supabase-js';

/** Postgres unique_violation: another request created the same row first. */
const UNIQUE_VIOLATION = '23505';

type ConversationParties = {
  listingId: string;
  buyerId: string;
  sellerId: string;
};

/**
 * Returns the buyer's conversation about a listing, creating it when needed.
 * There is at most one per (listing, buyer); RLS lets only the buyer create it,
 * and only for an active listing owned by `sellerId`.
 */
export async function findOrCreateConversation(
  supabase: SupabaseClient,
  { listingId, buyerId, sellerId }: ConversationParties,
): Promise<string> {
  const findExisting = () =>
    supabase
      .from('conversations')
      .select('id')
      .eq('listing_id', listingId)
      .eq('buyer_id', buyerId)
      .maybeSingle();

  const existing = await findExisting();
  if (existing.error) throw existing.error;
  if (existing.data) return String(existing.data.id);

  const created = await supabase
    .from('conversations')
    .insert({ listing_id: listingId, buyer_id: buyerId, seller_id: sellerId })
    .select('id')
    .single();
  if (!created.error) return String(created.data.id);

  if (created.error.code === UNIQUE_VIOLATION) {
    const again = await findExisting();
    if (again.data) return String(again.data.id);
  }
  throw created.error;
}

/**
 * The seller's WhatsApp number (digits only) when they opted in to share it,
 * otherwise null. The get_seller_contact RPC only returns a row for signed-in
 * non-owners of an active listing whose seller enabled phone_revealed. After 100
 * different listings in 24 h it raises RATE_LIMIT_CONTACT_DAILY, which is
 * treated like "no number" here.
 */
export async function fetchSellerWhatsApp(
  supabase: SupabaseClient,
  listingId: string,
): Promise<string | null> {
  const { data, error } = await supabase.rpc('get_seller_contact', { p_listing: listingId });
  if (error) return null;
  // The RPC returns a set of rows, not a single object.
  const row = Array.isArray(data) ? data[0] : data;
  const number: string | null | undefined = row?.whatsapp_number || row?.phone_e164;
  const digits = number?.replace(/\D/g, '');
  return digits ? digits : null;
}

/** wa.me link with a prefilled first message. */
export function buildWhatsAppUrl(digits: string, message: string): string {
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
