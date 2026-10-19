import { emptyProfileForm, saveProfile, validateProfileForm } from '@/lib/profile-form';

const valid = { ...emptyProfileForm, displayName: 'Ana B.' };

describe('validateProfileForm', () => {
  it('accepts a name with no phone', () => {
    expect(validateProfileForm(valid)).toEqual({ ok: true, phoneE164: null });
  });

  it('normalizes the phone', () => {
    expect(validateProfileForm({ ...valid, phone: '701 1234' })).toEqual({
      ok: true,
      phoneE164: '+5997011234',
    });
  });

  it('reports each invalid field', () => {
    expect(
      validateProfileForm({ ...emptyProfileForm, bio: 'a'.repeat(301), phone: '123' }),
    ).toEqual({
      ok: false,
      errors: {
        displayName: 'profile.displayNameRequired',
        bio: 'profile.bioTooLong',
        phone: 'profile.phoneInvalid',
      },
    });
  });
});

describe('saveProfile', () => {
  function fakeSupabase() {
    const calls: { table: string; op: string; payload: unknown }[] = [];
    const client = {
      from: (table: string) => ({
        update: (payload: unknown) => ({
          eq: async () => {
            calls.push({ table, op: 'update', payload });
            return { error: null };
          },
        }),
        upsert: async (payload: unknown) => {
          calls.push({ table, op: 'upsert', payload });
          return { error: null };
        },
      }),
    };
    return { client: client as never, calls };
  }

  it('saves the profile and the contact row', async () => {
    const { client, calls } = fakeSupabase();
    await saveProfile(
      client,
      'U1',
      { ...valid, areaId: '3', bio: ' Hi ', phoneRevealed: true },
      '+5997011234',
    );
    expect(calls).toEqual([
      {
        table: 'profiles',
        op: 'update',
        payload: { display_name: 'Ana B.', bio: 'Hi', area_id: 3 },
      },
      {
        table: 'profile_contact',
        op: 'upsert',
        payload: { user_id: 'U1', phone_e164: '+5997011234', phone_revealed: true },
      },
    ]);
  });

  it('turns WhatsApp off when the phone is removed', async () => {
    const { client, calls } = fakeSupabase();
    await saveProfile(client, 'U1', { ...valid, phoneRevealed: true }, null);
    expect(calls[1].payload).toEqual({ user_id: 'U1', phone_e164: null, phone_revealed: false });
  });

  it('adds extra profile fields (onboarding)', async () => {
    const { client, calls } = fakeSupabase();
    await saveProfile(client, 'U1', valid, null, { onboarded_at: 'now' });
    expect(calls[0].payload).toMatchObject({ onboarded_at: 'now' });
  });
});
