import { getEnv } from '@/lib/env';

describe('getEnv', () => {
  const original = process.env;

  afterEach(() => {
    process.env = original;
  });

  it('throws a descriptive error when configuration is missing', () => {
    process.env = { ...original };
    delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

    expect(() => getEnv()).toThrow(/Invalid environment configuration/);
  });
});
