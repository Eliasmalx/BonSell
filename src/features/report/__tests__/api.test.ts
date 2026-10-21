import { fetchReportTarget, submitReport } from '@/features/report/api';
import { createFakeSupabase } from '@/test-utils/fake-supabase';

describe('fetchReportTarget', () => {
  it.each([
    ['listing', 'listings', { title: 'Kayak' }, 'Kayak'],
    ['user', 'profiles', { display_name: 'Sol' }, 'Sol'],
    ['message', 'messages', { body: 'Send the deposit first' }, 'Send the deposit first'],
  ] as const)('summarises a %s', async (type, table, row, summary) => {
    const fake = createFakeSupabase();
    fake.respond(table, { data: row });
    fake.respond('reports', { data: [] });
    await expect(
      fetchReportTarget(fake.client as never, { type, id: 'x1' }, 'r1'),
    ).resolves.toEqual({ summary, alreadyReported: false });
  });

  it('knows when the reporter already has an open report', async () => {
    const fake = createFakeSupabase();
    fake.respond('listings', { data: { title: 'Kayak' } });
    fake.respond('reports', { data: [{ id: 'rep1' }] });
    const info = await fetchReportTarget(fake.client as never, { type: 'listing', id: 'l1' }, 'r1');
    expect(info.alreadyReported).toBe(true);
  });

  it('has no summary when the target is gone', async () => {
    const fake = createFakeSupabase();
    fake.respond('messages', { data: null });
    fake.respond('reports', { data: [] });
    const info = await fetchReportTarget(fake.client as never, { type: 'message', id: 'm1' }, 'r1');
    expect(info.summary).toBeNull();
  });
});

describe('submitReport', () => {
  const input = {
    target: { type: 'user' as const, id: 'u1' },
    reporterId: 'r1',
    reason: 'harassment' as const,
    details: '',
  };

  it('sends the report row', async () => {
    const fake = createFakeSupabase();
    fake.respond('reports', { error: null });
    await expect(submitReport(fake.client as never, input)).resolves.toBe('sent');
    expect(fake.inserts[0].rows).toEqual({
      reporter_id: 'r1',
      reported_user_id: 'u1',
      reason: 'harassment',
      details: null,
    });
  });

  it('reports a duplicate instead of failing', async () => {
    const fake = createFakeSupabase();
    fake.respond('reports', { error: { code: '23505' } });
    await expect(submitReport(fake.client as never, input)).resolves.toBe('duplicate');
  });

  it('throws other errors', async () => {
    const fake = createFakeSupabase();
    const error = { code: '500' };
    fake.respond('reports', { error });
    await expect(submitReport(fake.client as never, input)).rejects.toBe(error);
  });
});
