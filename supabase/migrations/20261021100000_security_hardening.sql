-- Security hardening from the pre-launch audit (docs/audit-2026-10-19.md).
--  1. B1  profiles: users may only update their editable columns, not rating_avg /
--         rating_count (kept by refresh_profile_rating, which is security definer).
--  2. B2  listings: created_at, views_count, id and updated_at are no longer
--         writable from the API, so the daily listing limit cannot be dodged by
--         backdating and the "newest" feed cannot be pinned with a future date.
--         Column grants, as conversations/messages already use.
--  3. M22 listing_images: storage_path must be inside {owner}/{listing}/.
--  4. M24 increment_listing_views is no longer callable by anon (unlimited view
--         inflation); get_seller_contact is limited to 100 distinct listings per
--         user per 24 h so opted-in numbers cannot be scraped in bulk.
--  5. M25 reports.resolved_by: on delete set null, so a moderator profile can be deleted.
--  6. M33 handle_new_user: truncate display_name from metadata to the 50-char limit.

-- 1. Profiles ------------------------------------------------------------------

revoke insert, update on public.profiles from anon, authenticated;
grant update (display_name, area_id, bio, avatar_url, onboarded_at)
  on public.profiles to authenticated;

-- 2. Listings ------------------------------------------------------------------

-- New columns must be added to these lists when clients need to write them.
revoke insert, update on public.listings from anon, authenticated;
grant insert (
  user_id, category_id, area_id, title, description, price_cents, status,
  condition, is_negotiable
) on public.listings to authenticated;
grant update (
  category_id, area_id, title, description, price_cents, status, condition,
  is_negotiable
) on public.listings to authenticated;

-- 3. Listing images ------------------------------------------------------------

-- The client uploads to {user_id}/{listing_id}/{filename} (src/lib/publish-listing.ts).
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
    split_part(storage_path, '/', 1) = auth.uid()::text
    and split_part(storage_path, '/', 2) = listing_id::text
    and exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.user_id = auth.uid()
        and l.status <> 'removed'
    )
  );

-- 4. RPC abuse limits ----------------------------------------------------------

revoke execute on function public.increment_listing_views(uuid) from public, anon;
grant execute on function public.increment_listing_views(uuid) to authenticated;

-- Which seller contacts a user saw in the last 24 h. Only get_seller_contact
-- (security definer) reads or writes it; rows older than 24 h are deleted on the
-- user's next call, so it keeps no browsing history beyond the window.
create table public.contact_reveals (
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  revealed_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create index idx_contact_reveals_user_time on public.contact_reveals (user_id, revealed_at desc);

alter table public.contact_reveals enable row level security;
revoke all on public.contact_reveals from anon, authenticated;

-- Same contract as before (row only for signed-in non-owners of an active listing
-- whose seller enabled phone_revealed), plus RATE_LIMIT_CONTACT_DAILY after 100
-- different listings in 24 h. Seeing the same listing again does not count.
create or replace function public.get_seller_contact(p_listing uuid)
returns table (phone_e164 text, whatsapp_number text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null or not exists (
    select 1
    from public.listings l
    join public.profile_contact c on c.user_id = l.user_id
    where l.id = p_listing
      and l.status = 'active'
      and c.phone_revealed
      and l.user_id <> v_user
  ) then
    return;
  end if;

  perform public.lock_rate_limit('contact', v_user);

  delete from public.contact_reveals r
  where r.user_id = v_user
    and r.revealed_at <= now() - interval '24 hours';

  if not exists (
    select 1 from public.contact_reveals r
    where r.user_id = v_user and r.listing_id = p_listing
  ) then
    if (select count(*) from public.contact_reveals r where r.user_id = v_user) >= 100 then
      raise exception 'RATE_LIMIT_CONTACT_DAILY' using errcode = 'P0001';
    end if;
    insert into public.contact_reveals (user_id, listing_id) values (v_user, p_listing);
  end if;

  return query
  select c.phone_e164, c.whatsapp_number
  from public.listings l
  join public.profile_contact c on c.user_id = l.user_id
  where l.id = p_listing;
end;
$$;

-- 5. Reports -------------------------------------------------------------------

alter table public.reports
  drop constraint reports_resolved_by_fkey,
  add constraint reports_resolved_by_fkey
    foreign key (resolved_by) references public.profiles(id) on delete set null;

-- 6. Signup trigger ------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      left(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), 50),
      'user_' || substr(new.id::text, 1, 8)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
