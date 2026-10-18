-- Seller ratings, part 2:
--  1. Keep profiles.rating_avg / rating_count in sync with public.ratings.
--  2. Only allow rating the other participant of a real conversation:
--     a conversation is required, and both people must have written in it.
--     (The original policy accepted ratings without any conversation.)

-- 1. Aggregates --------------------------------------------------------------

-- Recomputes one user's average and count. SECURITY DEFINER because the
-- reviewer cannot update another user's profile row under RLS.
create or replace function public.refresh_profile_rating(p_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.profiles p
  set rating_avg = coalesce(
        (select round(avg(r.rating)::numeric, 2)
         from public.ratings r
         where r.reviewed_user_id = p_user_id),
        0),
      rating_count = (
        select count(*)
        from public.ratings r
        where r.reviewed_user_id = p_user_id)
  where p.id = p_user_id;
$$;

-- Internal helper: not callable from the API.
revoke execute on function public.refresh_profile_rating(uuid) from public, anon, authenticated;

create or replace function public.on_rating_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op in ('INSERT', 'UPDATE') then
    perform public.refresh_profile_rating(new.reviewed_user_id);
  end if;
  if tg_op in ('UPDATE', 'DELETE') then
    perform public.refresh_profile_rating(old.reviewed_user_id);
  end if;
  return null;
end;
$$;

create trigger ratings_refresh_profile
  after insert or update or delete on public.ratings
  for each row execute function public.on_rating_change();

-- Backfill: profiles never had their aggregates maintained.
update public.profiles p
set rating_avg = coalesce(s.avg_rating, 0),
    rating_count = coalesce(s.count_ratings, 0)
from (
  select pr.id,
         round(avg(r.rating)::numeric, 2) as avg_rating,
         count(r.id) as count_ratings
  from public.profiles pr
  left join public.ratings r on r.reviewed_user_id = pr.id
  group by pr.id
) s
where s.id = p.id;

-- 2. Who can rate whom -------------------------------------------------------

drop policy "ratings_insert_reviewer" on public.ratings;

create policy "ratings_insert_after_chat"
  on public.ratings
  for insert
  to authenticated
  with check (
    reviewer_id = auth.uid()
    and conversation_id is not null
    and exists (
      select 1
      from public.conversations c
      where c.id = conversation_id
        -- The reviewer and the rated user are the two participants.
        and auth.uid() in (c.buyer_id, c.seller_id)
        and reviewed_user_id in (c.buyer_id, c.seller_id)
        and reviewed_user_id <> auth.uid()
        and (listing_id is null or listing_id = c.listing_id)
        -- Both of them have written at least one message.
        and exists (
          select 1 from public.messages m
          where m.conversation_id = c.id and m.sender_id = c.buyer_id
        )
        and exists (
          select 1 from public.messages m
          where m.conversation_id = c.id and m.sender_id = c.seller_id
        )
    )
  );

-- One rating per reviewer per conversation is already enforced by the
-- ratings_unique_per_conversation constraint (now that conversation_id is
-- always set for new ratings).
