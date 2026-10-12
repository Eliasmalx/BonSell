import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { getEnv } from '@/lib/env';

let client: SupabaseClient | null = null;

/**
 * Lazily creates the Supabase client so importing this module never throws
 * when the environment is not configured yet.
 * Safe to call from non-React contexts (scripts, API routes).
 */
export function getSupabase(): SupabaseClient {
  if (client) return client;

  const env = getEnv();
  client = createClient(env.EXPO_PUBLIC_SUPABASE_URL, env.EXPO_PUBLIC_SUPABASE_ANON_KEY, {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      // The magic-link callback exchanges a code for a session, which requires
      // the PKCE flow and a stored code verifier.
      flowType: 'pkce',
      detectSessionInUrl: false,
    },
  });

  return client;
}

/**
 * React hook to get Supabase client safely on client-side only.
 * Returns null during SSR, then the client after hydration.
 * Use this in React components instead of getSupabase().
 */
export function useSupabase(): SupabaseClient | null {
  const [client, setClient] = useState<SupabaseClient | null>(null);

  useEffect(() => {
    // Only initialize on client side
    if (typeof window !== 'undefined') {
      const run = async () => {
        setClient(getSupabase());
      };
      void run();
    }
  }, []);

  return client;
}
