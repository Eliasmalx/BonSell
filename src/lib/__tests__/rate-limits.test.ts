import { getRateLimit, rateLimitMessage } from '@/lib/rate-limits';

describe('getRateLimit', () => {
  it('recognises each database limit', () => {
    expect(getRateLimit({ message: 'RATE_LIMIT_LISTINGS_DAILY', code: 'P0001' })).toBe(
      'listingsDaily',
    );
    expect(getRateLimit({ message: 'RATE_LIMIT_CONVERSATIONS_DAILY' })).toBe('conversationsDaily');
    expect(getRateLimit({ message: 'RATE_LIMIT_MESSAGES_BURST' })).toBe('messagesBurst');
    expect(getRateLimit({ message: 'RATE_LIMIT_MESSAGES_DAILY' })).toBe('messagesDaily');
  });

  it('ignores other errors', () => {
    expect(getRateLimit({ message: 'new row violates row-level security policy' })).toBeNull();
    expect(getRateLimit(new Error('network'))).toBeNull();
    expect(getRateLimit(null)).toBeNull();
    expect(getRateLimit('RATE_LIMIT_LISTINGS_DAILY')).toBeNull();
  });
});

describe('rateLimitMessage', () => {
  it('gives the i18n key and the limit', () => {
    expect(rateLimitMessage('listingsDaily')).toEqual({
      key: 'rateLimit.listingsDaily',
      values: { limit: 10 },
    });
  });
});
