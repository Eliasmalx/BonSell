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

/** The publish form as typed. Ids are strings (chip values); price is in dollars. */
export type ListingFormValues = {
  title: string;
  description: string;
  price: string;
  categoryId: string | null;
  areaId: string | null;
  condition: string | null;
  isNegotiable: boolean;
};

export const emptyListingForm: ListingFormValues = {
  title: '',
  description: '',
  price: '',
  categoryId: null,
  areaId: null,
  condition: null,
  isNegotiable: false,
};

/** Form fields in screen order; the first one with an error gets scrolled to. */
export const LISTING_FORM_FIELDS = ['title', 'description', 'category', 'area', 'price'] as const;
export type ListingFormField = (typeof LISTING_FORM_FIELDS)[number];

/** i18n keys of the error per field. */
export type ListingFormErrors = Partial<Record<ListingFormField, string>>;

/** Validates the whole form; `parsePrice` turns the typed price into cents (null if invalid). */
export function validateListingForm(
  values: ListingFormValues,
  parsePrice: (price: string) => number | null,
): ListingFormErrors {
  const errors: ListingFormErrors = { ...validateListingText(values.title, values.description) };
  if (!values.categoryId) errors.category = 'publish.categoryRequired';
  if (!values.areaId) errors.area = 'publish.areaRequired';
  if (parsePrice(values.price) === null) errors.price = 'publish.priceRequired';
  return errors;
}

export function firstErrorField(errors: ListingFormErrors): ListingFormField | null {
  return LISTING_FORM_FIELDS.find((field) => errors[field]) ?? null;
}

/**
 * Categories where "condition" (new, used…) means nothing: housing, jobs,
 * services and events are not physical items for sale.
 */
const CATEGORIES_WITHOUT_CONDITION = new Set(['housing', 'jobs', 'services', 'events-community']);

export function categoryHasCondition(slug: string | undefined): boolean {
  return !slug || !CATEGORIES_WITHOUT_CONDITION.has(slug);
}

/** i18n interpolation values for the listing text messages and counters. */
export const listingTextLimits = {
  min: LISTING_TITLE_MIN,
  max: LISTING_TITLE_MAX,
  descriptionMax: LISTING_DESCRIPTION_MAX,
} as const;
