-- Explicit onboarding signal.
-- The signup trigger fills display_name with a placeholder ("user_<id>"), so it
-- cannot be used to detect whether the user already completed onboarding.
-- Nullable timestamptz: null means onboarding has not been completed yet.

alter table public.profiles
  add column onboarded_at timestamptz;

comment on column public.profiles.onboarded_at is
  'When the user completed the onboarding flow. Null until then.';

-- No new policy needed: the existing "profiles_update_own" policy already lets
-- the owner update their own row, including onboarded_at.
