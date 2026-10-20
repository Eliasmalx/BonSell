-- Reports, part 2 (listing-safety skill: report listings, users and chat messages):
--  1. One open report per reporter and target: reporting the same listing, user
--     or message again while it is open/reviewing is refused. Once a moderator
--     resolves it, it can be reported again.
--  2. The insert policy now also refuses reporting yourself, your own listing or
--     your own message, and messages from conversations you are not part of.

-- 1. One open report per target -------------------------------------------------

-- Duplicates that already exist are kept (moderators may want them) but closed,
-- so the unique indexes below can be created.
with ranked as (
  select
    id,
    row_number() over (
      partition by reporter_id, coalesce(listing_id, reported_user_id, message_id)
      order by created_at
    ) as position
  from public.reports
  where status in ('open', 'reviewing')
)
update public.reports r
set status = 'dismissed',
    resolved_at = now()
from ranked
where ranked.id = r.id
  and ranked.position > 1;

create unique index reports_one_open_per_listing
  on public.reports (reporter_id, listing_id)
  where listing_id is not null and status in ('open', 'reviewing');

create unique index reports_one_open_per_user
  on public.reports (reporter_id, reported_user_id)
  where reported_user_id is not null and status in ('open', 'reviewing');

create unique index reports_one_open_per_message
  on public.reports (reporter_id, message_id)
  where message_id is not null and status in ('open', 'reviewing');

-- 2. Who can report what ---------------------------------------------------------

drop policy if exists "reports_insert_auth" on public.reports;

create policy "reports_insert_auth"
  on public.reports
  for insert
  to authenticated
  with check (
    reporter_id = auth.uid()
    and status = 'open'
    and resolved_at is null
    and resolved_by is null
    -- Someone else's listing.
    and (
      listing_id is null
      or exists (
        select 1 from public.listings l
        where l.id = listing_id and l.user_id <> auth.uid()
      )
    )
    -- Someone else.
    and (reported_user_id is null or reported_user_id <> auth.uid())
    -- Someone else's message, in one of the reporter's conversations.
    and (
      message_id is null
      or exists (
        select 1
        from public.messages m
        join public.conversations c on c.id = m.conversation_id
        where m.id = message_id
          and m.sender_id <> auth.uid()
          and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
      )
    )
  );
