import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import * as Linking from 'expo-linking';
import { useSupabase, getSupabase } from '@/lib/supabase';
import { User, Session } from '@supabase/supabase-js';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  /** True when the signed-in user finished the onboarding flow. */
  onboardingCompleted: boolean;
  /**
   * True while the user opened a password-recovery link and must set a new
   * password before entering the app.
   */
  recoveryMode: boolean;
  signInWithPassword: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string) => Promise<{ error: Error | null }>;
  /** Sends a password-recovery link; the callback emits PASSWORD_RECOVERY. */
  resetPassword: (email: string) => Promise<{ error: Error | null }>;
  updatePassword: (password: string) => Promise<{ error: Error | null }>;
  /** Leaves recovery mode once the new password is saved. */
  endRecovery: () => void;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
  /** Marks the current user as onboarded without refetching. */
  completeOnboarding: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  // Onboarding status is keyed by user id so a stale value from a previous
  // session never leaks into the next one.
  const [onboardingState, setOnboardingState] = useState<{
    userId: string;
    completed: boolean;
  } | null>(null);

  const supabase = useSupabase();
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!supabase) return;

    // Initial session.
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setAuthReady(true);
    });

    // Auth state changes.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setAuthReady(true);
      // Supabase emits this after the recovery link is exchanged for a session.
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true);
      if (event === 'SIGNED_OUT') setRecoveryMode(false);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  // Resolve whether the signed-in user still has to complete onboarding.
  useEffect(() => {
    if (!supabase || !userId) return;

    let active = true;
    supabase
      .from('profiles')
      .select('onboarded_at')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return;
        setOnboardingState({ userId, completed: Boolean(data?.onboarded_at) });
      });

    return () => {
      active = false;
    };
  }, [supabase, userId]);

  const signInWithPassword = async (email: string, password: string) => {
    const supabase = getSupabase();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signUp = async (email: string, password: string) => {
    const supabase = getSupabase();
    const { error } = await supabase.auth.signUp({ email, password });
    return { error };
  };

  const resetPassword = async (email: string) => {
    const supabase = getSupabase();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      // Must match an allowed redirect URL in the Supabase project and the
      // `scheme` declared in app.json. The callback exchanges the code and
      // emits PASSWORD_RECOVERY.
      redirectTo: Linking.createURL('/callback'),
    });
    return { error };
  };

  const updatePassword = async (password: string) => {
    const supabase = getSupabase();
    const { error } = await supabase.auth.updateUser({ password });
    return { error };
  };

  const endRecovery = useCallback(() => setRecoveryMode(false), []);

  const signOut = async () => {
    const supabase = getSupabase();
    await supabase.auth.signOut();
  };

  const refreshSession = async () => {
    const supabase = getSupabase();
    const {
      data: { session },
    } = await supabase.auth.refreshSession();
    setSession(session);
    setUser(session?.user ?? null);
  };

  const completeOnboarding = useCallback(() => {
    if (userId) setOnboardingState({ userId, completed: true });
  }, [userId]);

  const onboardingResolved = !!userId && onboardingState?.userId === userId;
  const loading = !authReady || (!!userId && !onboardingResolved);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        onboardingCompleted: onboardingResolved && onboardingState!.completed,
        recoveryMode,
        signInWithPassword,
        signUp,
        resetPassword,
        updatePassword,
        endRecovery,
        signOut,
        refreshSession,
        completeOnboarding,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}