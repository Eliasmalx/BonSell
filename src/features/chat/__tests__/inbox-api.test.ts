import { ZodError } from 'zod';

import { fetchInbox, subscribeToInbox } from '@/features/chat/inbox-api';

const row = {
  id: 'c1',
  listing_id: 'l1',
  listing_title: 'Kayak',
  listing_status: 'active',
  listing_image_path: 'u/l1/a_thumb.jpg',
  other_user_id: 's1',
  other_display_name: 'Sol',
  other_avatar_url: null,
  last_message_body: 'Still available?',
  last_message_sender_id: 'b1',
  last_message_at: '2026-10-21T10:00:00Z',
  unread_count: 2,
  created_at: '2026-10-20T10:00:00Z',
};

const rpcClient = (result: { data?: unknown; error?: unknown }) =>
  ({ rpc: jest.fn(async () => ({ data: null, error: null, ...result })) }) as never;

describe('fetchInbox', () => {
  it('returns the validated rows', async () => {
    await expect(fetchInbox(rpcClient({ data: [row] }))).resolves.toEqual([row]);
  });

  it('refuses rows that do not match the schema', async () => {
    await expect(
      fetchInbox(rpcClient({ data: [{ ...row, unread_count: 'two' }] })),
    ).rejects.toBeInstanceOf(ZodError);
  });

  it('throws the database error', async () => {
    const error = { message: 'offline' };
    await expect(fetchInbox(rpcClient({ error }))).rejects.toBe(error);
  });
});

describe('subscribeToInbox', () => {
  it('calls back on conversation changes and unsubscribes', () => {
    let listener: () => void = () => {};
    const channel = {
      on: (_type: string, _filter: unknown, callback: () => void) => {
        listener = callback;
        return channel;
      },
      subscribe: () => channel,
    };
    const supabase = { channel: () => channel, removeChannel: jest.fn() };
    const onChange = jest.fn();
    const unsubscribe = subscribeToInbox(supabase as never, 'u1', onChange);
    listener();
    unsubscribe();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(supabase.removeChannel).toHaveBeenCalledWith(channel);
  });
});
