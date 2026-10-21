import { saveErrorMessage, submitLabel, toListingFields } from '@/features/publish/editor-helpers';

describe('toListingFields', () => {
  it('converts the form into database fields', () => {
    expect(
      toListingFields({
        title: '  Kayak  ',
        description: ' Good ',
        price: '125.50',
        categoryId: '3',
        areaId: '2',
        condition: null,
        isNegotiable: false,
      }),
    ).toEqual({
      category_id: 3,
      area_id: 2,
      title: 'Kayak',
      description: 'Good',
      price_cents: 12550,
      condition: null,
      is_negotiable: false,
    });
  });
});

describe('submitLabel', () => {
  it('says what the button will do, or the current step', () => {
    expect(submitLabel('create', false, null)).toEqual({ key: 'publish.publish' });
    expect(submitLabel('create', true, null)).toEqual({ key: 'publish.retry' });
    expect(submitLabel('edit', true, null)).toEqual({ key: 'publish.saveChanges' });
    expect(submitLabel('create', false, { step: 'listing' })).toEqual({ key: 'publish.creating' });
    expect(submitLabel('edit', true, { step: 'listing' })).toEqual({ key: 'publish.saving' });
    expect(submitLabel('create', false, { step: 'photos', done: 1, total: 3 })).toEqual({
      key: 'publish.progress.photos',
      values: { done: 1, total: 3 },
    });
    expect(submitLabel('create', false, { step: 'activating' })).toEqual({
      key: 'publish.progress.activating',
    });
  });
});

describe('saveErrorMessage', () => {
  it('names the rate limit, or falls back to the generic error', () => {
    expect(saveErrorMessage({ message: 'RATE_LIMIT_LISTINGS_DAILY' }, 'create').key).toBe(
      'rateLimit.listingsDaily',
    );
    expect(saveErrorMessage(new Error('offline'), 'create')).toEqual({
      key: 'publish.createError',
    });
    expect(saveErrorMessage(new Error('offline'), 'edit')).toEqual({ key: 'publish.saveError' });
  });
});
