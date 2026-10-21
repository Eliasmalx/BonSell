import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import * as Linking from 'expo-linking';
import { useSupabase, getSupabase } from '@/lib/supabase';
import type { AuthError, Session, User } from '@supabase/supabase-js';

/**
 * Where email links (confirmation, password recovery) send the user back.
 * Must be listed under Authentication → URL Configuration → Redirect URLs in
 * the Supabase project, and match the `scheme` in app.json on native.
 */
const callbackUrl = (type: 'signup' | 'recovery') =>
  Linking.createURL('/callback', { queryParams: { type } });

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
  /**
   * True when the onboarding status could not be loaded (e.g. offline). The
   * user is not sent to onboarding in that case; call `retryAuthCheck`.
   */
  authCheckFailed: boolean;
  retryAuthCheck: () => void;
  signInWithPassword: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  /**
   * Creates the account. With "Confirm email" on (the hosted default) there is
   * no session yet: `needsConfirmation` asks the user to open the emailed link.
   */
  signUp: (
    email: string,
    password: string,
  ) => Promise<{ error: AuthError | null; needsConfirmation: boolean }>;
  /** Sends the sign-up confirmation link again. */
  resendConfirmation: (email: string) => Promise<{ error: AuthError | null }>;
  /**
   * Phone sign-in, step 1: texts a one-time code to an E.164 number. Signs in an
   * existing phone account or creates a new one (separate from email accounts).
   */
  sendPhoneCode: (phoneE164: string) => Promise<{ error: AuthError | null }>;
  /** Phone sign-in, step 2: the code from the SMS starts the session. */
  verifyPhoneCode: (phoneE164: string, code: string) => Promise<{ error: AuthError | null }>;
  /** Sends a password-recovery link; the callback emits PASSWORD_RECOVERY. */
  resetPassword: (email: string) => Promise<{ error: AuthError | null }>;
  updatePassword: (password: string) => Promise<{ error: AuthError | null }>;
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
  const [authCheckFailed, setAuthCheckFailed] = useState(false);
  // Bumped by retryAuthCheck to run the session and onboarding checks again.
  const [checkAttempt, setCheckAttempt] = useState(0);

  const supabase = useSupabase();
  const userId = user?.id ?? null;

  // Initial session. Reading it can fail when the stored session must be
  // refreshed offline; retryAuthCheck runs it again.
  useEffect(() => {
    if (!supabase || authReady) return;
    let active = true;
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!active) return;
        setSession(session);
        setUser(session?.user ?? null);
        setAuthReady(true);
      })
      .catch(() => {
        if (active) setAuthCheckFailed(true);
      });
    return () => {
      active = false;
    };
  }, [supabase, authReady, checkAttempt]);

  useEffect(() => {
    if (!supabase) return;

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
      .then(
        ({ data, error }) => {
          if (!active) return;
          // A failed request is not "not onboarded": keep loading and let the
          // user retry instead of forcing the onboarding form.
          if (error) {
            setAuthCheckFailed(true);
            return;
          }
          setAuthCheckFailed(false);
          setOnboardingState({ userId, completed: Boolean(data?.onboarded_at) });
        },
        () => {
          if (active) setAuthCheckFailed(true);
        },
      );

    return () => {
      active = false;
    };
  }, [supabase, userId, checkAttempt]);

  const retryAuthCheck = useCallback(() => {
    setAuthCheckFailed(false);
    setCheckAttempt((attempt) => attempt + 1);
  }, []);

  const signInWithPassword = async (email: string, password: string) => {
    const supabase = getSupabase();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signUp = async (email: string, password: string) => {
    const supabase = getSupabase();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: callbackUrl('signup') },
    });
    return { error, needsConfirmation: !error && !data.session };
  };

  const resendConfirmation = async (email: string) => {
    const supabase = getSupabase();
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: callbackUrl('signup') },
    });
    return { error };
  };

  const sendPhoneCode = async (phoneE164: string) => {
    const supabase = getSupabase();
    const { error } = await supabase.auth.signInWithOtp({
      phone: phoneE164,
      options: { channel: 'sms', shouldCreateUser: true },
    });
    return { error };
  };

  const verifyPhoneCode = async (phoneE164: string, code: string) => {
    const supabase = getSupabase();
    const { error } = await supabase.auth.verifyOtp({
      phone: phoneE164,
      token: code.replace(/\s/g, ''),
      type: 'sms',
    });
    return { error };
  };

  const resetPassword = async (email: string) => {
    const supabase = getSupabase();
    // The callback exchanges the code and Supabase emits PASSWORD_RECOVERY.
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: callbackUrl('recovery'),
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
        authCheckFailed,
        retryAuthCheck,
        signInWithPassword,
        signUp,
        resendConfirmation,
        sendPhoneCode,
        verifyPhoneCode,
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
