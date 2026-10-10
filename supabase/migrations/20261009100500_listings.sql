-- Listings. Public read only for active listings; owners manage their own.
-- Soft delete via `status` (no user-facing DELETE policy).

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category_id bigint not null references public.categories(id),
  area_id bigint not null references public.areas(id),
  title text not null check (char_length(title) between 5 and 100),
  description text not null default '' check (char_length(description) <= 4000),
  price_cents integer not null default 0 check (price_cents >= 0),
  status text not null default 'active' check (
    status in ('active', 'paused', 'sold', 'expired', 'removed')
  ),
  condition text check (condition in ('new', 'like_new', 'good', 'fair', 'poor')),
  is_negotiable boolean not null default false,
  views_count integer not null default 0 check (views_count >= 0),
  search_vector tsvector generated always as (
    to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(description, ''))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_listings_feed on public.listings (created_at desc) where status = 'active';
create index idx_listings_cat_area on public.listings (category_id, area_id, created_at desc)
  where status = 'active';
create index idx_listings_price on public.listings (price_cents) where status = 'active';
create index idx_listings_area_price on public.listings (area_id, price_cents) where status = 'active';
create index idx_listings_user on public.listings (user_id, created_at desc);
create index idx_listings_search on public.listings using gin (search_vector);

alter table public.listings enable row level security;

create policy "listings_select_public"
  on public.listings
  for select
  to anon, authenticated
  using (status = 'active' or user_id = auth.uid());

create policy "listings_insert_own"
  on public.listings
  for insert
  to authenticated
  with check (user_id = auth.uid());

-- Owners cannot edit or reactivate listings removed by moderation.
create policy "listings_update_own"
  on public.listings
  for update
  to authenticated
  using (user_id = auth.uid() and status <> 'removed')
  with check (user_id = auth.uid());

create trigger set_listings_updated_at
  before update on public.listings
  for each row execute function public.set_updated_at();

create or replace function public.increment_listing_views(p_listing uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.listings
  set views_count = views_count + 1
  where id = p_listing and status = 'active';
$$;
