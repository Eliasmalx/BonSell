import {
  LISTING_DESCRIPTION_MAX,
  LISTING_TITLE_MAX,
  LISTING_TITLE_MIN,
  categoryHasCondition,
  emptyListingForm,
  firstErrorField,
  validateListingForm,
  validateListingText,
  type ListingFormValues,
} from '@/lib/listing-validation';
import { parsePriceToCents } from '@/lib/price';

const text = (length: number) => 'a'.repeat(length);

describe('validateListingText', () => {
  it('accepts titles at both limits and an empty description', () => {
    expect(validateListingText(text(LISTING_TITLE_MIN), '')).toEqual({});
    expect(validateListingText(text(LISTING_TITLE_MAX), '')).toEqual({});
  });

  it('requires a title', () => {
    expect(validateListingText('   ', '').title).toBe('publish.titleRequired');
  });

  it('rejects titles outside the length range', () => {
    expect(validateListingText(text(LISTING_TITLE_MIN - 1), '').title).toBe('publish.titleLength');
    expect(validateListingText(text(LISTING_TITLE_MAX + 1), '').title).toBe('publish.titleLength');
  });

  it('measures the title after trimming, as it is saved', () => {
    expect(validateListingText(`  ${text(LISTING_TITLE_MIN - 1)}  `, '').title).toBe(
      'publish.titleLength',
    );
    expect(validateListingText(`  ${text(LISTING_TITLE_MAX)}  `, '')).toEqual({});
  });

  it('limits the description', () => {
    expect(validateListingText(text(10), text(LISTING_DESCRIPTION_MAX))).toEqual({});
    expect(validateListingText(text(10), text(LISTING_DESCRIPTION_MAX + 1)).description).toBe(
      'publish.descriptionTooLong',
    );
  });

  it('counts an emoji as two units, never more permissive than the database', () => {
    expect(validateListingText('🌴'.repeat(51), '').title).toBe('publish.titleLength');
  });
});

describe('validateListingForm', () => {
  const valid: ListingFormValues = {
    ...emptyListingForm,
    title: 'Reliable compact car',
    price: '3750',
    categoryId: '2',
    areaId: '1',
  };

  it('accepts a complete form', () => {
    expect(validateListingForm(valid, parsePriceToCents)).toEqual({});
  });

  it('reports every missing field with its message', () => {
    expect(validateListingForm(emptyListingForm, parsePriceToCents)).toEqual({
      title: 'publish.titleRequired',
      category: 'publish.categoryRequired',
      area: 'publish.areaRequired',
      price: 'publish.priceRequired',
    });
  });

  it('accepts a free item (price 0) but not an invalid price', () => {
    expect(validateListingForm({ ...valid, price: '0' }, parsePriceToCents)).toEqual({});
    expect(validateListingForm({ ...valid, price: 'abc' }, parsePriceToCents)).toEqual({
      price: 'publish.priceRequired',
    });
  });

  it('finds the first field with an error in screen order', () => {
    expect(firstErrorField({ price: 'x', category: 'y' })).toBe('category');
    expect(firstErrorField({})).toBeNull();
  });
});

describe('categoryHasCondition', () => {
  it('hides condition for categories that are not physical items', () => {
    expect(categoryHasCondition('housing')).toBe(false);
    expect(categoryHasCondition('jobs')).toBe(false);
    expect(categoryHasCondition('services')).toBe(false);
    expect(categoryHasCondition('events-community')).toBe(false);
  });

  it('shows it for items and before a category is picked', () => {
    expect(categoryHasCondition('vehicles')).toBe(true);
    expect(categoryHasCondition(undefined)).toBe(true);
  });
});
