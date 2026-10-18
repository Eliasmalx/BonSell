import {
  MAX_PRICE_CENTS,
  formatCentsForInput,
  formatPrice,
  nextPriceInput,
  parsePriceToCents,
} from '@/lib/price';

describe('parsePriceToCents', () => {
  it.each([
    ['2', 200],
    ['0', 0],
    ['1500', 150000],
    ['2.5', 250],
    ['2,5', 250],
    ['2.50', 250],
    ['2,05', 205],
    ['2.', 200],
    ['.5', 50],
    [' 12 ', 1200],
  ])('reads %p as dollars -> %p cents', (input, cents) => {
    expect(parsePriceToCents(input)).toBe(cents);
  });

  it.each(['', '.', ',', '2.505', '1.500.00', '2,5,0', '$2', '-2', 'abc'])(
    'rejects %p',
    (input) => {
      expect(parsePriceToCents(input)).toBeNull();
    },
  );

  it('rejects prices above the database integer range', () => {
    expect(parsePriceToCents('21474836.47')).toBe(MAX_PRICE_CENTS);
    expect(parsePriceToCents('21474836.48')).toBeNull();
  });
});

describe('nextPriceInput', () => {
  it('accepts partial prices while typing', () => {
    expect(nextPriceInput('', '2')).toBe('2');
    expect(nextPriceInput('2', '2,')).toBe('2,');
    expect(nextPriceInput('2,', '2,5')).toBe('2,5');
    expect(nextPriceInput('2,5', '')).toBe('');
  });

  it('ignores a third decimal, a second separator and other characters', () => {
    expect(nextPriceInput('1.50', '1.500')).toBe('1.50');
    expect(nextPriceInput('1.5', '1.5.')).toBe('1.5');
    expect(nextPriceInput('2', '2a')).toBe('2');
    expect(nextPriceInput('', '1.500')).toBe('');
  });
});

describe('formatCentsForInput', () => {
  it.each([
    [200, '2'],
    [250, '2.50'],
    [205, '2.05'],
    [0, '0'],
    [150000, '1500'],
  ])('formats %p cents as %p', (cents, text) => {
    expect(formatCentsForInput(cents)).toBe(text);
  });

  it('round-trips through parsePriceToCents', () => {
    for (const cents of [0, 1, 99, 100, 250, 123456]) {
      expect(parsePriceToCents(formatCentsForInput(cents))).toBe(cents);
    }
  });
});

describe('formatPrice', () => {
  it('drops the cents for whole amounts and keeps them otherwise', () => {
    expect(formatPrice(55000, 'en')).toBe('$550');
    expect(formatPrice(250, 'en')).toBe('$2.50');
    expect(formatPrice(375000, 'en')).toBe('$3,750');
  });

  it('follows the locale conventions', () => {
    // Intl separates the amount and the currency with a non-breaking space.
    expect(formatPrice(250, 'es').replace(/\s/g, ' ')).toBe('2,50 US$');
    expect(formatPrice(375000, 'nl').replace(/\s/g, ' ')).toBe('US$ 3.750');
  });
});
