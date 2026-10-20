import { buildReportRow, isDuplicateReport, parseReportTarget, reportHref } from '@/lib/reports';

describe('report routes', () => {
  it('keeps the short form for listings', () => {
    expect(reportHref({ type: 'listing', id: 'l1' })).toBe('/report/l1');
  });

  it('adds the type for users and messages', () => {
    expect(reportHref({ type: 'user', id: 'u1' })).toBe('/report/u1?type=user');
    expect(reportHref({ type: 'message', id: 'm1' })).toBe('/report/m1?type=message');
  });

  it('parses the route back, defaulting to a listing', () => {
    expect(parseReportTarget({ id: 'l1' })).toEqual({ type: 'listing', id: 'l1' });
    expect(parseReportTarget({ id: 'u1', type: 'user' })).toEqual({ type: 'user', id: 'u1' });
    expect(parseReportTarget({ id: ['m1'], type: ['message'] })).toEqual({
      type: 'message',
      id: 'm1',
    });
  });

  it('rejects a missing id or an unknown type', () => {
    expect(parseReportTarget({})).toBeNull();
    expect(parseReportTarget({ id: 'x', type: 'profile' })).toBeNull();
  });
});

describe('buildReportRow', () => {
  it('fills the column of the target and trims the details', () => {
    expect(
      buildReportRow({ type: 'message', id: 'm1' }, 'me', 'scam', '  asked for a code '),
    ).toEqual({ reporter_id: 'me', message_id: 'm1', reason: 'scam', details: 'asked for a code' });
  });

  it('stores empty details as null', () => {
    expect(buildReportRow({ type: 'user', id: 'u1' }, 'me', 'spam', '   ')).toEqual({
      reporter_id: 'me',
      reported_user_id: 'u1',
      reason: 'spam',
      details: null,
    });
  });
});

describe('isDuplicateReport', () => {
  it('recognises the unique violation', () => {
    expect(isDuplicateReport({ code: '23505' })).toBe(true);
    expect(isDuplicateReport({ code: '42501' })).toBe(false);
    expect(isDuplicateReport(null)).toBe(false);
  });
});
