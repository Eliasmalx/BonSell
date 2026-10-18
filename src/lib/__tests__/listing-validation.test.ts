import {
  LISTING_DESCRIPTION_MAX,
  LISTING_TITLE_MAX,
  LISTING_TITLE_MIN,
  validateListingText,
} from '@/lib/listing-validation';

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
