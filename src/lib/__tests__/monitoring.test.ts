import * as Sentry from '@sentry/react-native';

import { reportError } from '@/lib/monitoring';

jest.mock('@sentry/react-native', () => ({
  captureException: jest.fn(),
  init: jest.fn(),
  wrap: (component: unknown) => component,
}));

beforeEach(() => {
  jest.mocked(Sentry.captureException).mockClear();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('reportError', () => {
  it('reports Error instances as they are, tagged with the context', () => {
    const error = new Error('boom');
    reportError('Fetch listings', error);
    expect(Sentry.captureException).toHaveBeenCalledWith(error, {
      tags: { context: 'Fetch listings' },
    });
    expect(console.error).toHaveBeenCalledWith('Fetch listings error:', error);
  });

  it('turns Supabase error objects into an Error with their message and code', () => {
    reportError('Send message', { message: 'permission denied', code: '42501', details: null });
    const [exception, hint] = jest.mocked(Sentry.captureException).mock.calls[0];
    expect(exception).toBeInstanceOf(Error);
    expect((exception as Error).message).toBe('permission denied');
    expect(hint).toEqual({ tags: { context: 'Send message', code: '42501' } });
  });

  it('handles values that are not objects', () => {
    reportError('Load', 'offline');
    const [exception] = jest.mocked(Sentry.captureException).mock.calls[0];
    expect((exception as Error).message).toBe('offline');
  });
});
