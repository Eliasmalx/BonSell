-- Chat, part 2:
--  1. Keep conversations.last_message_at in sync with messages (it was never set).
--  2. Lock down writes: participants could edit any column of any message
--     (including the other person's body) and re-point a conversation to
--     another listing or user. Clients may now only insert the columns they
--     own; everything else is maintained by the database.
--  3. Read state: the recipient marks a conversation as read through an RPC.
--  4. One call for the inbox: last message, other participant and unread count.

-- 1. last_message_at ---------------------------------------------------------

-- SECURITY DEFINER because participants can no longer update conversations.
create or replace function public.on_message_inserted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversations c
  set last_message_at = greatest(coalesce(c.last_message_at, new.created_at), new.created_at)
  where c.id = new.conversation_id;
  return null;
end;
$$;

-- Internal helper: not callable from the API.
revoke execute on function public.on_message_inserted() from public, anon, authenticated;

create trigger messages_touch_conversation
  after insert on public.messages
  for each row execute function public.on_message_inserted();

-- Backfill: existing conversations never had it maintained.
update public.conversations c
set last_message_at = m.max_created_at
from (
  select conversation_id, max(created_at) as max_created_at
  from public.messages
  group by conversation_id
) m
where m.conversation_id = c.id;

-- 2. Write lock-down ---------------------------------------------------------

drop policy if exists "conversations_update_participants" on public.conversations;
drop policy if exists "messages_update_participant" on public.messages;

revoke update on public.conversations from anon, authenticated;
revoke update on public.messages from anon, authenticated;

-- Inserts: only the identifying columns. created_at, last_message_at and
-- read_at come from defaults, so they cannot be backdated or pre-marked read.
revoke insert on public.conversations from anon, authenticated;
grant insert (listing_id, buyer_id, seller_id) on public.conversations to authenticated;

revoke insert on public.messages from anon, authenticated;
grant insert (conversation_id, sender_id, body) on public.messages to authenticated;

-- 3. Read state --------------------------------------------------------------

create index idx_messages_unread on public.messages (conversation_id) where read_at is null;

-- Marks the other participant's messages in a conversation as read. Only a
-- participant can call it, and it only ever sets read_at on received messages.
create or replace function public.mark_conversation_read(p_conversation uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.messages m
  set read_at = now()
  where m.conversation_id = p_conversation
    and m.read_at is null
    and m.sender_id <> auth.uid()
    and exists (
      select 1
      from public.conversations c
      where c.id = p_conversation
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    );
$$;

revoke execute on function public.mark_conversation_read(uuid) from public, anon;
grant execute on function public.mark_conversation_read(uuid) to authenticated;

-- 4. Inbox -------------------------------------------------------------------

-- The caller's conversations, newest activity first. SECURITY INVOKER: every
-- table is read under the caller's RLS, so a listing that is no longer active
-- (and not theirs) comes back with null listing columns.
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
    img.storage_path,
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
    select i.storage_path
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
