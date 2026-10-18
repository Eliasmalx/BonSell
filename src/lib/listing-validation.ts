/**
 * Listing text limits. They mirror the database: the `listings` CHECK
 * constraints (20261009100500_listings.sql) and the 60-character title trigger
 * (20261018120000_listings_title_max_60.sql); change them together.
 *
 * JS counts UTF-16 units (an emoji counts as 2) while Postgres char_length
 * counts code points, so the client is never more permissive than the DB.
 */
export const LISTING_TITLE_MIN = 5;
export const LISTING_TITLE_MAX = 60;
export const LISTING_DESCRIPTION_MAX = 4000;

export type ListingTextErrors = {
  title?: 'publish.titleRequired' | 'publish.titleLength';
  description?: 'publish.descriptionTooLong';
};

/** Validates title and description the way they are saved (trimmed). */
export function validateListingText(title: string, description: string): ListingTextErrors {
  const errors: ListingTextErrors = {};
  const trimmedTitle = title.trim();

  if (!trimmedTitle) {
    errors.title = 'publish.titleRequired';
  } else if (trimmedTitle.length < LISTING_TITLE_MIN || trimmedTitle.length > LISTING_TITLE_MAX) {
    errors.title = 'publish.titleLength';
  }
  if (description.trim().length > LISTING_DESCRIPTION_MAX) {
    errors.description = 'publish.descriptionTooLong';
  }
  return errors;
}

/** i18n interpolation values for the listing text messages and counters. */
export const listingTextLimits = {
  min: LISTING_TITLE_MIN,
  max: LISTING_TITLE_MAX,
  descriptionMax: LISTING_DESCRIPTION_MAX,
} as const;
