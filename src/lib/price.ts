/**
 * Price entry in dollars. Users type whole dollars with optional cents
 * ("2" -> $2.00, "2,5" -> $2.50); the app stores integer cents (USD).
 */

/** Largest value of the Postgres `integer` column `listings.price_cents`. */
export const MAX_PRICE_CENTS = 2_147_483_647;

// Digits with at most one decimal separator ("." or ",") and two decimals.
// No thousands separators: "1.500" is ambiguous between locales.
const PRICE_INPUT = /^\d*(?:[.,]\d{0,2})?$/;

/**
 * Returns the next value for a price field: the typed text when it is a valid
 * partial price, otherwise the previous value (so a third decimal, a second
 * separator or letters are simply not accepted).
 */
export function nextPriceInput(previous: string, text: string): string {
  return PRICE_INPUT.test(text) ? text : previous;
}

/** Converts a typed price to integer cents, or null when it is not a valid price. */
export function parsePriceToCents(text: string): number | null {
  const value = text.trim();
  if (!PRICE_INPUT.test(value)) return null;

  const [whole = '', fraction = ''] = value.split(/[.,]/);
  if (!whole && !fraction) return null;

  const cents = Number(whole || '0') * 100 + Number(fraction.padEnd(2, '0'));
  return cents <= MAX_PRICE_CENTS ? cents : null;
}

/** Formats stored cents for an editable price field: 200 -> "2", 250 -> "2.50". */
export function formatCentsForInput(cents: number): string {
  const whole = Math.floor(cents / 100);
  const rest = cents % 100;
  return rest === 0 ? String(whole) : `${whole}.${String(rest).padStart(2, '0')}`;
}

/**
 * Display price in USD for the given locale. Whole amounts drop the cents
 * ("$550", "550 US$"); others keep two decimals ("$2.50", "2,50 US$").
 */
export function formatPrice(cents: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}
