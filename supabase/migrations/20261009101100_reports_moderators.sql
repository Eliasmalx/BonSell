-- Moderation tables: moderators (admin-only visibility) and reports.
-- Reports allow flagging listings, users, and messages; moderator actions
-- are restricted to users listed as moderators.

create table public.moderators (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  appointed_at timestamptz not null default now()
);

alter table public.moderators enable row level security;

create policy "moderators_select_own"
  on public.moderators
  for select
  to authenticated
  using (user_id = auth.uid());

create or replace function public.is_moderator()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.moderators where user_id = auth.uid()
  );
$$;

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid references public.listings(id) on delete set null,
  reported_user_id uuid references public.profiles(id) on delete set null,
  message_id uuid references public.messages(id) on delete set null,
  reason text not null check (
    reason in ('spam', 'scam', 'inappropriate', 'harassment', 'other')
  ),
  details text check (char_length(details) <= 1000),
  status text not null default 'open' check (
    status in ('open', 'reviewing', 'actioned', 'dismissed')
  ),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles(id),
  constraint report_target_check check (
    ((listing_id is not null)::int
     + (reported_user_id is not null)::int
     + (message_id is not null)::int) = 1
  )
);

create index idx_reports_open on public.reports (created_at) where status = 'open';
create index idx_reports_reporter on public.reports (reporter_id);

alter table public.reports enable row level security;

create policy "reports_insert_auth"
  on public.reports
  for insert
  to authenticated
  with check (reporter_id = auth.uid());

create policy "reports_select_reporter_or_mod"
  on public.reports
  for select
  to authenticated
  using (reporter_id = auth.uid() or public.is_moderator());

create policy "reports_update_moderator"
  on public.reports
  for update
  to authenticated
  using (public.is_moderator())
  with check (public.is_moderator());
