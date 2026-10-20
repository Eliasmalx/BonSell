import { listingShareMessage, listingShareUrl } from '@/lib/share';

describe('listingShareUrl', () => {
  it('uses the current web origin', () => {
    expect(listingShareUrl('l1', { webOrigin: 'https://bontrato.example' })).toBe(
      'https://bontrato.example/listing/l1',
    );
  });

  it('falls back to the configured public web address (native apps)', () => {
    expect(listingShareUrl('l1', { publicWebUrl: 'https://bontrato.example/' })).toBe(
      'https://bontrato.example/listing/l1',
    );
  });

  it('has no link without an http(s) address', () => {
    expect(listingShareUrl('l1', {})).toBeNull();
    expect(listingShareUrl('l1', { publicWebUrl: 'bonsell://' })).toBeNull();
  });
});

describe('listingShareMessage', () => {
  it('puts the title, price and app name before the link', () => {
    expect(
      listingShareMessage(
        { title: 'Dive gear', priceLabel: '$125', appName: 'bon trato' },
        'https://x.example/listing/l1',
      ),
    ).toBe('Dive gear · $125 · bon trato\nhttps://x.example/listing/l1');
  });

  it('shares only the text without a link', () => {
    expect(
      listingShareMessage({ title: 'Dive gear', priceLabel: '$125', appName: 'bon trato' }, null),
    ).toBe('Dive gear · $125 · bon trato');
  });
});
