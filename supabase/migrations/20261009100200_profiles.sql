-- Public profile data (safe to read by anyone).
-- Email lives only in auth.users and is never copied here.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 50),
  avatar_url text,
  area_id bigint references public.areas(id),
  bio text check (bio is null or char_length(bio) <= 500),
  rating_avg numeric(3, 2) not null default 0.00 check (rating_avg between 0 and 5),
  rating_count integer not null default 0 check (rating_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_profiles_area on public.profiles (area_id);

alter table public.profiles enable row level security;

create policy "profiles_select_public"
  on public.profiles
  for select
  to anon, authenticated
  using (true);

create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();
