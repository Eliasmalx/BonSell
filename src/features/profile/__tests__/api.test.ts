import { ZodError } from 'zod';

import {
  fetchOwnProfile,
  fetchProfileForm,
  markOnboarded,
  setPhoneRevealed,
} from '@/features/profile/api';
import { formatPhoneForInput } from '@/lib/phone';
import { createFakeSupabase } from '@/test-utils/fake-supabase';

const profile = {
  id: 'u1',
  display_name: 'Ana',
  avatar_url: null,
  area_id: 1,
  areas: { slug: 'hato' },
  created_at: '2026-01-01T00:00:00Z',
  bio: null,
  rating_avg: '4.00',
  rating_count: 1,
};

describe('fetchOwnProfile', () => {
  it('returns the profile, the active count and the phone settings', async () => {
    const fake = createFakeSupabase();
    fake.respond('profiles', { data: profile });
    fake.respond('listings', { count: 4 });
    fake.respond('profile_contact', { data: { phone_revealed: true, phone_e164: '+5997000001' } });
    await expect(fetchOwnProfile(fake.client as never, 'u1')).resolves.toEqual({
      profile,
      activeCount: 4,
      phoneRevealed: true,
      hasPhone: true,
    });
  });

  it('shows no count when counting fails, and no phone without a contact row', async () => {
    const fake = createFakeSupabase();
    fake.respond('profiles', { data: profile });
    fake.respond('listings', { error: { message: 'timeout' } });
    fake.respond('profile_contact', { data: null });
    const own = await fetchOwnProfile(fake.client as never, 'u1');
    expect(own.activeCount).toBeNull();
    expect(own.hasPhone).toBe(false);
    expect(own.phoneRevealed).toBe(false);
  });

  it('throws when the profile cannot be loaded', async () => {
    const fake = createFakeSupabase();
    const error = { message: 'offline' };
    fake.respond('profiles', { error });
    await expect(fetchOwnProfile(fake.client as never, 'u1')).rejects.toBe(error);
  });

  it('refuses a profile that does not match the schema', async () => {
    const fake = createFakeSupabase();
    fake.respond('profiles', { data: { ...profile, id: 42 } });
    await expect(fetchOwnProfile(fake.client as never, 'u1')).rejects.toBeInstanceOf(ZodError);
  });
});

describe('setPhoneRevealed', () => {
  it('saves the choice for the user', async () => {
    const fake = createFakeSupabase();
    fake.respond('profile_contact', { error: null });
    await setPhoneRevealed(fake.client as never, 'u1', true);
    expect(fake.inserts).toEqual([
      { table: 'profile_contact', rows: { user_id: 'u1', phone_revealed: true } },
    ]);
  });

  it('throws when saving fails', async () => {
    const fake = createFakeSupabase();
    const error = { message: 'denied' };
    fake.respond('profile_contact', { error });
    await expect(setPhoneRevealed(fake.client as never, 'u1', true)).rejects.toBe(error);
  });
});

describe('fetchProfileForm', () => {
  it('turns the stored profile and contact into form values', async () => {
    const fake = createFakeSupabase();
    fake.respond('profiles', { data: { display_name: 'Ana', area_id: 3, bio: null } });
    fake.respond('profile_contact', { data: { phone_e164: '+5997000001', phone_revealed: true } });
    await expect(fetchProfileForm(fake.client as never, 'u1')).resolves.toEqual({
      displayName: 'Ana',
      areaId: '3',
      bio: '',
      phone: formatPhoneForInput('+5997000001'),
      phoneRevealed: true,
    });
  });

  it('has an empty phone without a contact row', async () => {
    const fake = createFakeSupabase();
    fake.respond('profiles', { data: { display_name: 'Ana', area_id: null, bio: 'Hi' } });
    fake.respond('profile_contact', { data: null });
    const values = await fetchProfileForm(fake.client as never, 'u1');
    expect(values).toMatchObject({ areaId: null, bio: 'Hi', phone: '', phoneRevealed: false });
  });

  it('throws when the contact cannot be loaded (never saves over it with blanks)', async () => {
    const fake = createFakeSupabase();
    const error = { message: 'offline' };
    fake.respond('profiles', { data: { display_name: 'Ana', area_id: null, bio: null } });
    fake.respond('profile_contact', { error });
    await expect(fetchProfileForm(fake.client as never, 'u1')).rejects.toBe(error);
  });
});

describe('markOnboarded', () => {
  it('throws when the profile cannot be updated', async () => {
    const fake = createFakeSupabase();
    const error = { message: 'denied' };
    fake.respond('profiles', { error });
    await expect(markOnboarded(fake.client as never, 'u1')).rejects.toBe(error);
  });
});
