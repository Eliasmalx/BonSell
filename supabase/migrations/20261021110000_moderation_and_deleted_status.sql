-- Moderation (audit B4) and a separate status for owner deletions (audit M26).
--  1. listings.status gains 'deleted': the owner's "Delete" sets it, 'removed' is
--     now only set by moderation. Existing 'removed' rows were all owner deletions
--     (moderators had no way to remove listings), so they become 'deleted'.
--     Owners can no longer set 'removed' themselves, and neither status can be
--     edited or reactivated by the owner.
--  2. moderation_actions: audit trail of who removed or restored which listing.
--  3. moderate_listing(listing, action, reason): the only way to remove or restore
--     a listing. Callable by moderators, and from the SQL editor / service role
--     (no signed-in user). Removing also closes the listing's open reports.

-- 1. Deleted status ----------------------------------------------------------------

alter table public.listings drop constraint listings_status_check;
alter table public.listings add constraint listings_status_check check (
  status in ('active', 'paused', 'sold', 'expired', 'removed', 'deleted')
);

update public.listings set status = 'deleted' where status = 'removed';

drop policy if exists "listings_update_own" on public.listings;
create policy "listings_update_own"
  on public.listings
  for update
  to authenticated
  using (user_id = auth.uid() and status not in ('removed', 'deleted'))
  with check (user_id = auth.uid() and status <> 'removed');

drop policy if exists "listing_images_insert_owner" on public.listing_images;
drop policy if exists "listing_images_update_owner" on public.listing_images;

create policy "listing_images_insert_owner"
  on public.listing_images
  for insert
  to authenticated
  with check (
    split_part(storage_path, '/', 1) = auth.uid()::text
    and split_part(storage_path, '/', 2) = listing_id::text
    and exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.user_id = auth.uid()
        and l.status not in ('removed', 'deleted')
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
        and l.status not in ('removed', 'deleted')
    )
  )
  with check (
    split_part(storage_path, '/', 1) = auth.uid()::text
    and split_part(storage_path, '/', 2) = listing_id::text
    and exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.user_id = auth.uid()
        and l.status not in ('removed', 'deleted')
    )
  );

-- 2. Audit trail -------------------------------------------------------------------

create table public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.listings(id) on delete set null,
  -- Null when the action was run from the SQL editor or with the service role.
  moderator_id uuid references public.profiles(id) on delete set null,
  action text not null check (action in ('remove', 'restore')),
  previous_status text not null,
  reason text check (char_length(reason) <= 500),
  created_at timestamptz not null default now()
);

create index idx_moderation_actions_listing on public.moderation_actions (listing_id, created_at desc);

alter table public.moderation_actions enable row level security;
revoke all on public.moderation_actions from anon, authenticated;
grant select on public.moderation_actions to authenticated;

create policy "moderation_actions_select_moderator"
  on public.moderation_actions
  for select
  to authenticated
  using (public.is_moderator());

-- 3. RPC ----------------------------------------------------------------------------

-- Returns the listing's new status. 'restore' puts back the status the listing had
-- before its last removal (or 'paused' if unknown). Removing twice is a no-op.
create or replace function public.moderate_listing(
  p_listing uuid,
  p_action text,
  p_reason text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_status text;
  v_new text;
begin
  if v_actor is not null and not public.is_moderator() then
    raise exception 'NOT_MODERATOR' using errcode = '42501';
  end if;

  select l.status into v_status from public.listings l where l.id = p_listing for update;
  if not found then
    raise exception 'LISTING_NOT_FOUND' using errcode = 'P0002';
  end if;

  if p_action = 'remove' then
    if v_status = 'removed' then
      return v_status;
    end if;
    v_new := 'removed';
  elsif p_action = 'restore' then
    if v_status <> 'removed' then
      raise exception 'LISTING_NOT_REMOVED' using errcode = 'P0001';
    end if;
    select a.previous_status into v_new
    from public.moderation_actions a
    where a.listing_id = p_listing and a.action = 'remove'
    order by a.created_at desc
    limit 1;
    v_new := coalesce(v_new, 'paused');
  else
    raise exception 'INVALID_ACTION' using errcode = '22023';
  end if;

  update public.listings set status = v_new where id = p_listing;

  insert into public.moderation_actions (listing_id, moderator_id, action, previous_status, reason)
  values (p_listing, v_actor, p_action, v_status, p_reason);

  if p_action = 'remove' then
    update public.reports
    set status = 'actioned', resolved_at = now(), resolved_by = v_actor
    where listing_id = p_listing and status in ('open', 'reviewing');
  end if;

  return v_new;
end;
$$;

revoke execute on function public.moderate_listing(uuid, text, text) from public, anon;
grant execute on function public.moderate_listing(uuid, text, text) to authenticated, service_role;
