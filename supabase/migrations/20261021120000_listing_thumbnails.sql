-- Listing thumbnails (audit I4). The Supabase free plan has no image
-- transformations, so the app uploads a small copy (~480 px wide) next to each
-- photo and cards load that instead of the full 1600 px photo.
--  1. listing_images.thumb_path: null for photos uploaded before thumbnails
--     (cards fall back to storage_path). It must be in the same
--     {owner}/{listing}/ folder as the photo, which the RLS policies already
--     check for storage_path.
--  2. get_my_conversations returns the cover thumbnail when there is one. Same
--     signature and columns as before.

-- 1. Column ------------------------------------------------------------------------

alter table public.listing_images
  add column thumb_path text unique,
  add constraint listing_images_thumb_same_folder check (
    thumb_path is null
    or (
      split_part(thumb_path, '/', 1) = split_part(storage_path, '/', 1)
      and split_part(thumb_path, '/', 2) = split_part(storage_path, '/', 2)
      and split_part(thumb_path, '/', 4) = ''
    )
  );

-- 2. Inbox -------------------------------------------------------------------------

-- Copied from 20261019120000_chat_integrity_and_read_state.sql; only the cover
-- image changed.
create or replace function public.get_my_conversations()
returns table (
  id uuid,
  listing_id uuid,
  listing_title text,
  listing_status text,
  listing_image_path text,
  other_user_id uuid,
  other_display_name text,
  other_avatar_url text,
  last_message_body text,
  last_message_sender_id uuid,
  last_message_at timestamptz,
  unread_count integer,
  created_at timestamptz
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    c.id,
    c.listing_id,
    l.title,
    l.status,
    coalesce(img.thumb_path, img.storage_path),
    other.id,
    other.display_name,
    other.avatar_url,
    lm.body,
    lm.sender_id,
    c.last_message_at,
    (
      select count(*)::integer
      from public.messages m
      where m.conversation_id = c.id
        and m.read_at is null
        and m.sender_id <> auth.uid()
    ),
    c.created_at
  from public.conversations c
  left join public.listings l on l.id = c.listing_id
  left join public.profiles other
    on other.id = case when c.buyer_id = auth.uid() then c.seller_id else c.buyer_id end
  left join lateral (
    select i.storage_path, i.thumb_path
    from public.listing_images i
    where i.listing_id = c.listing_id
    order by i.sort_order
    limit 1
  ) img on true
  left join lateral (
    select m.body, m.sender_id
    from public.messages m
    where m.conversation_id = c.id
    order by m.created_at desc
    limit 1
  ) lm on true
  where c.buyer_id = auth.uid() or c.seller_id = auth.uid()
  order by coalesce(c.last_message_at, c.created_at) desc;
$$;

revoke execute on function public.get_my_conversations() from public, anon;
grant execute on function public.get_my_conversations() to authenticated;
