/**
 * Public link to a listing, for sharing outside the app (WhatsApp, Facebook…).
 * On the web it is the page itself. Native apps need the public web address in
 * EXPO_PUBLIC_WEB_URL (e.g. https://bontrato.example); without it there is no
 * link anyone could open, so only the text is shared.
 */
export function listingShareUrl(
  listingId: string,
  { webOrigin, publicWebUrl }: { webOrigin?: string | null; publicWebUrl?: string | null },
): string | null {
  const base = (webOrigin || publicWebUrl || '').trim().replace(/\/+$/, '');
  if (!/^https?:\/\//.test(base)) return null;
  return `${base}/listing/${encodeURIComponent(listingId)}`;
}

/** The text shared with the link: "Title · $25 · bon trato". */
export function listingShareMessage(
  { title, priceLabel, appName }: { title: string; priceLabel: string; appName: string },
  url: string | null,
): string {
  const text = `${title} · ${priceLabel} · ${appName}`;
  return url ? `${text}\n${url}` : text;
}
