import {
  emptyHomeFilters,
  hasAnyFilter,
  panelFilterCount,
  parseHomeParams,
  priceRangeError,
  toHomeParams,
  toPrefixTsQuery,
} from '@/lib/listing-search';

describe('toPrefixTsQuery', () => {
  it('requires every word, each as a prefix', () => {
    expect(toPrefixTsQuery('compact car')).toBe('compact:* & car:*');
    expect(toPrefixTsQuery('Dining TAB')).toBe('dining:* & tab:*');
  });

  it('drops punctuation and tsquery operators', () => {
    expect(toPrefixTsQuery("o'neill & co | !")).toBe('o:* & neill:* & co:*');
    expect(toPrefixTsQuery('wi-fi')).toBe('wi:* & fi:*');
    expect(toPrefixTsQuery('(car):*')).toBe('car:*');
  });

  it('keeps accented letters', () => {
    expect(toPrefixTsQuery('Café Ñandú')).toBe('café:* & ñandú:*');
  });

  it('returns null when there is nothing to search', () => {
    expect(toPrefixTsQuery('')).toBeNull();
    expect(toPrefixTsQuery('  !? ')).toBeNull();
  });
});

describe('URL params', () => {
  it('round-trips every filter', () => {
    const filters = {
      q: 'dive gear',
      category: 'boats-diving',
      area: 'rincon',
      min: '50',
      max: '200.50',
      sort: 'price_asc' as const,
    };
    expect(parseHomeParams(toHomeParams(filters))).toEqual(filters);
  });

  it('leaves defaults out of the URL', () => {
    expect(toHomeParams(emptyHomeFilters)).toEqual({});
  });

  it('drops invalid values', () => {
    expect(
      parseHomeParams({
        area: 'Atlantis!',
        min: 'cheap',
        max: '-5',
        sort: 'random',
        q: ['a', 'b'],
      }),
    ).toEqual({ ...emptyHomeFilters, q: 'a' });
  });

  it('keeps an unknown area slug, which then matches no listings', () => {
    expect(parseHomeParams({ area: 'atlantis' }).area).toBe('atlantis');
  });
});

describe('filter counts', () => {
  it('counts area, price range and sort as panel filters', () => {
    expect(panelFilterCount(emptyHomeFilters)).toBe(0);
    expect(
      panelFilterCount({
        ...emptyHomeFilters,
        area: 'hato',
        min: '5',
        max: '9',
        sort: 'price_desc',
      }),
    ).toBe(3);
  });

  it('knows when anything narrows the results', () => {
    expect(hasAnyFilter(emptyHomeFilters)).toBe(false);
    expect(hasAnyFilter({ ...emptyHomeFilters, q: 'car' })).toBe(true);
    expect(hasAnyFilter({ ...emptyHomeFilters, category: 'pets' })).toBe(true);
  });
});

describe('priceRangeError', () => {
  it('accepts empty, one-sided and ordered ranges', () => {
    expect(priceRangeError('', '')).toBeNull();
    expect(priceRangeError('10', '')).toBeNull();
    expect(priceRangeError('10', '10')).toBeNull();
  });

  it('rejects a minimum above the maximum', () => {
    expect(priceRangeError('200', '50')).toBe('home.priceRangeError');
  });

  it('rejects an invalid price', () => {
    expect(priceRangeError('.', '')).toBe('home.priceInvalid');
  });
});
