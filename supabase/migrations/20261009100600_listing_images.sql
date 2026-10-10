-- Listing images (max 8 per listing, enforced by trigger).
-- Owners manage their own images; SELECT is allowed for public/owner view.

create table public.listing_images (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  storage_path text not null unique,
  sort_order smallint not null default 0 check (sort_order between 0 and 7),
  created_at timestamptz not null default now()
);

create unique index idx_listing_images_listing_sort on public.listing_images (listing_id, sort_order);
create index idx_listing_images_listing on public.listing_images (listing_id);

alter table public.listing_images enable row level security;

create policy "listing_images_select"
  on public.listing_images
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and (l.status = 'active' or l.user_id = auth.uid())
    )
  );

create policy "listing_images_insert_owner"
  on public.listing_images
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.user_id = auth.uid()
        and l.status <> 'removed'
    )
  );

create policy "listing_images_update_owner"
  on public.listing_images
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.user_id = auth.uid()
        and l.status <> 'removed'
    )
  )
  with check (
    exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.user_id = auth.uid()
        and l.status <> 'removed'
    )
  );

create policy "listing_images_delete_owner"
  on public.listing_images
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.user_id = auth.uid()
    )
  );

create or replace function public.enforce_max_listing_images()
returns trigger
language plpgsql
as $$
declare
  cnt integer;
begin
  -- Lock the listing to avoid races from concurrent inserts.
  perform 1 from public.listings where id = new.listing_id for update;

  select count(*) into cnt
  from public.listing_images
  where listing_id = new.listing_id;

  if cnt >= 8 then
    raise exception 'MAX_IMAGES_EXCEEDED: listings can have at most 8 images' using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create trigger trg_enforce_max_listing_images
  before insert on public.listing_images
  for each row execute function public.enforce_max_listing_images();
