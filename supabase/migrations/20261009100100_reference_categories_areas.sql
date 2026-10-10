-- Reference data: categories and areas.
-- Read-only for clients; writes happen via service role / dashboard only.

create table public.categories (
  id bigint generated always as identity primary key,
  slug text not null unique,
  sort_order smallint not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index idx_categories_active_sort on public.categories (active, sort_order);

alter table public.categories enable row level security;

create policy "categories_select_public"
  on public.categories
  for select
  to anon, authenticated
  using (active = true);

create table public.areas (
  id bigint generated always as identity primary key,
  slug text not null unique,
  sort_order smallint not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index idx_areas_active_sort on public.areas (active, sort_order);

alter table public.areas enable row level security;

create policy "areas_select_public"
  on public.areas
  for select
  to anon, authenticated
  using (active = true);

insert into public.categories (slug, sort_order) values
  ('housing', 1),
  ('vehicles', 2),
  ('boats-diving', 3),
  ('jobs', 4),
  ('services', 5),
  ('tech-electronics', 6),
  ('home-garden', 7),
  ('fashion-baby-kids', 8),
  ('pets', 9),
  ('flea-market-free', 10),
  ('events-community', 11)
on conflict (slug) do nothing;

insert into public.areas (slug, sort_order) values
  ('kralendijk', 1),
  ('rincon', 2),
  ('playa', 3),
  ('hato', 4),
  ('antriol', 5),
  ('nikiboko', 6),
  ('sorobon', 7),
  ('belnem', 8)
on conflict (slug) do nothing;
