-- Ratings: allow buyers/sellers to rate each other after interaction.
-- Reviews are immutable; public read for showing stats.

create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  reviewed_user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid references public.listings(id) on delete set null,
  conversation_id uuid references public.conversations(id) on delete set null,
  rating int not null check (rating between 1 and 5),
  comment text check (char_length(comment) between 0 and 500),
  created_at timestamptz not null default now(),
  constraint ratings_no_self check (reviewer_id <> reviewed_user_id),
  constraint ratings_unique_per_conversation unique (reviewer_id, reviewed_user_id, conversation_id)
);

create index idx_ratings_reviewed on public.ratings (reviewed_user_id, created_at desc);
create index idx_ratings_reviewer on public.ratings (reviewer_id);
create index idx_ratings_conversation on public.ratings (conversation_id);

alter table public.ratings enable row level security;

-- Public read (to display average/count)
create policy "ratings_select_public"
  on public.ratings
  for select
  to anon, authenticated
  using (true);

-- Only reviewer can insert, must not be self, and must be participant in conversation if provided
create policy "ratings_insert_reviewer"
  on public.ratings
  for insert
  to authenticated
  with check (
    reviewer_id = auth.uid()
    and reviewer_id <> reviewed_user_id
    and (
      conversation_id is null
      or exists (
        select 1
        from public.conversations c
        where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
      )
    )
  );

-- No update/delete for regular users (immutable reviews)

-- Helper function to get user rating stats
create or replace function public.get_user_rating_stats(p_user_id uuid)
returns table (
  avg_rating numeric,
  count_ratings bigint
)
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(round(avg(rating)::numeric, 2), 0)::numeric as avg_rating,
         count(*) as count_ratings
  from public.ratings
  where reviewed_user_id = p_user_id;
$$;