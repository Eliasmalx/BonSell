import { ZodError } from 'zod';

import { fetchChatThread, insertMessage, subscribeToMessages } from '@/features/chat/api';
import { createFakeSupabase } from '@/test-utils/fake-supabase';

jest.mock('@/lib/monitoring', () => ({ reportError: jest.fn() }));

const profile = (id: string, name: string) => ({
  id,
  display_name: name,
  avatar_url: null,
  area_id: null,
  areas: null,
  created_at: '2026-01-01T00:00:00Z',
  bio: null,
  rating_avg: '0.00',
  rating_count: 0,
});

const conversation = {
  listing_id: 'l1',
  buyer_id: 'b1',
  seller_id: 's1',
  listings: { title: 'Kayak' },
  buyer: profile('b1', 'Ben'),
  seller: profile('s1', 'Sol'),
};

const message = (id: string, sender: string) => ({
  id,
  sender_id: sender,
  body: `hello ${id}`,
  created_at: '2026-10-21T10:00:00Z',
  read_at: null,
});

describe('fetchChatThread', () => {
  it('returns the conversation, the messages as sent and the rating state', async () => {
    const fake = createFakeSupabase();
    fake.respond('messages', { data: [message('m1', 'b1'), message('m2', 's1')] });
    fake.respond('conversations', { data: conversation });
    fake.respond('ratings', { data: { id: 'r1' } });
    const thread = await fetchChatThread(fake.client as never, 'c1', 'b1');
    expect(thread.conversation?.seller?.display_name).toBe('Sol');
    expect(thread.messages.map((m) => [m.id, m.status])).toEqual([
      ['m1', 'sent'],
      ['m2', 'sent'],
    ]);
    expect(thread.alreadyRated).toBe(true);
  });

  it('returns no conversation when the user is not part of it', async () => {
    const fake = createFakeSupabase();
    fake.respond('messages', { data: [] });
    fake.respond('conversations', { data: null });
    const thread = await fetchChatThread(fake.client as never, 'c1', 'x1');
    expect(thread.conversation).toBeNull();
  });

  it('refuses messages that do not match the schema', async () => {
    const fake = createFakeSupabase();
    fake.respond('messages', { data: [{ ...message('m1', 'b1'), body: null }] });
    fake.respond('conversations', { data: conversation });
    await expect(fetchChatThread(fake.client as never, 'c1', 'b1')).rejects.toBeInstanceOf(
      ZodError,
    );
  });
});

describe('insertMessage', () => {
  it('returns the stored message', async () => {
    const fake = createFakeSupabase();
    fake.respond('messages', { data: message('m9', 'b1') });
    const row = await insertMessage(fake.client as never, {
      conversationId: 'c1',
      senderId: 'b1',
      body: 'hello m9',
    });
    expect(row.id).toBe('m9');
    expect(fake.inserts).toEqual([
      { table: 'messages', rows: { conversation_id: 'c1', sender_id: 'b1', body: 'hello m9' } },
    ]);
  });

  it('throws the database error, such as a rate limit', async () => {
    const fake = createFakeSupabase();
    const error = { message: 'RATE_LIMIT_MESSAGES_BURST' };
    fake.respond('messages', { error });
    await expect(
      insertMessage(fake.client as never, { conversationId: 'c1', senderId: 'b1', body: 'x' }),
    ).rejects.toBe(error);
  });
});

describe('subscribeToMessages', () => {
  it('passes valid rows on and drops malformed ones', () => {
    const listeners: Record<string, (payload: { new: unknown }) => void> = {};
    const channel = {
      on: (
        _type: string,
        filter: { event: string },
        listener: (payload: { new: unknown }) => void,
      ) => {
        listeners[filter.event] = listener;
        return channel;
      },
      subscribe: () => channel,
    };
    const supabase = { channel: () => channel, removeChannel: jest.fn() };
    const onInsert = jest.fn();
    const onUpdate = jest.fn();

    const unsubscribe = subscribeToMessages(supabase as never, 'c1', { onInsert, onUpdate });
    listeners.INSERT({ new: message('m1', 's1') });
    listeners.INSERT({ new: { id: 'broken' } });
    listeners.UPDATE({ new: { ...message('m1', 's1'), read_at: '2026-10-21T11:00:00Z' } });
    unsubscribe();

    expect(onInsert).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ read_at: '2026-10-21T11:00:00Z' }),
    );
    expect(supabase.removeChannel).toHaveBeenCalledWith(channel);
  });
});
