-- Abuse limits (listing-safety skill: "rate-limit listing creation and messages per user").
--  1. listing-images bucket: 5 MB per file, images only (it used the 50 MiB global default).
--  2. Per-user limits on rolling windows, enforced in BEFORE INSERT triggers so the
--     API cannot bypass them:
--       listings              10 per 24 h
--       conversations (buyer) 20 per 24 h
--       messages              15 per minute and 300 per 24 h
--     Each violation raises a stable message (RATE_LIMIT_*) that the app maps to a
--     translated text; keep src/lib/rate-limits.ts in sync when changing a limit.
--     Inserts without a signed-in user (seed, migrations, service role) are not limited.

-- 1. Bucket -------------------------------------------------------------------

update storage.buckets
set file_size_limit = 5 * 1024 * 1024,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'listing-images';

-- 2. Rate limits --------------------------------------------------------------

-- Serializes one user's inserts of one kind, so two simultaneous requests cannot
-- both pass a count that only has room for one. Released at transaction end.
create or replace function public.lock_rate_limit(p_kind text, p_user uuid)
returns void
language sql
set search_path = ''
as $$
  select pg_advisory_xact_lock(hashtextextended(p_kind || ':' || p_user::text, 0));
$$;

revoke execute on function public.lock_rate_limit(text, uuid) from public, anon, authenticated;

-- SECURITY DEFINER: counts must not depend on what RLS lets the caller see
-- (e.g. their own listings that moderation removed still count).
create or replace function public.enforce_listing_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  perform public.lock_rate_limit('listings', new.user_id);
  if (
    select count(*)
    from public.listings l
    where l.user_id = new.user_id
      and l.created_at > now() - interval '24 hours'
  ) >= 10 then
    raise exception 'RATE_LIMIT_LISTINGS_DAILY' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create or replace function public.enforce_conversation_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  perform public.lock_rate_limit('conversations', new.buyer_id);
  if (
    select count(*)
    from public.conversations c
    where c.buyer_id = new.buyer_id
      and c.created_at > now() - interval '24 hours'
  ) >= 20 then
    raise exception 'RATE_LIMIT_CONVERSATIONS_DAILY' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create or replace function public.enforce_message_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  perform public.lock_rate_limit('messages', new.sender_id);
  if (
    select count(*)
    from public.messages m
    where m.sender_id = new.sender_id
      and m.created_at > now() - interval '1 minute'
  ) >= 15 then
    raise exception 'RATE_LIMIT_MESSAGES_BURST' using errcode = 'P0001';
  end if;
  if (
    select count(*)
    from public.messages m
    where m.sender_id = new.sender_id
      and m.created_at > now() - interval '24 hours'
  ) >= 300 then
    raise exception 'RATE_LIMIT_MESSAGES_DAILY' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- Trigger functions only: not callable from the API.
revoke execute on function public.enforce_listing_rate_limit() from public, anon, authenticated;
revoke execute on function public.enforce_conversation_rate_limit() from public, anon, authenticated;
revoke execute on function public.enforce_message_rate_limit() from public, anon, authenticated;

create trigger listings_rate_limit
  before insert on public.listings
  for each row execute function public.enforce_listing_rate_limit();

create trigger conversations_rate_limit
  before insert on public.conversations
  for each row execute function public.enforce_conversation_rate_limit();

create trigger messages_rate_limit
  before insert on public.messages
  for each row execute function public.enforce_message_rate_limit();

-- Indexes for the counts (listings already has idx_listings_user (user_id, created_at desc)).
create index idx_conversations_buyer_created on public.conversations (buyer_id, created_at desc);
create index idx_messages_sender_created on public.messages (sender_id, created_at desc);
