-- Saved searches (filters saved by the user).

create table public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  category_id bigint references public.categories(id),
  area_id bigint references public.areas(id),
  query_text text check (char_length(query_text) <= 100),
  min_price_cents integer check (min_price_cents >= 0),
  max_price_cents integer check (max_price_cents >= 0),
  notify_push boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint saved_search_prices_check check (
    max_price_cents is null
    or min_price_cents is null
    or max_price_cents >= min_price_cents
  )
);

create index idx_saved_searches_user on public.saved_searches (user_id);

alter table public.saved_searches enable row level security;

create policy "saved_searches_select_own"
  on public.saved_searches
  for select
  to authenticated
  using (user_id = auth.uid());

create policy "saved_searches_insert_own"
  on public.saved_searches
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "saved_searches_update_own"
  on public.saved_searches
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "saved_searches_delete_own"
  on public.saved_searches
  for delete
  to authenticated
  using (user_id = auth.uid());

create trigger set_saved_searches_updated_at
  before update on public.saved_searches
  for each row execute function public.set_updated_at();
