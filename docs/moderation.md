# Moderation guide

Until there is an admin screen, moderators work in the Supabase dashboard
(**SQL editor**). Everything below runs there. Queries from the SQL editor run
without a signed-in user, so `moderation_actions.moderator_id` and
`reports.resolved_by` stay empty: add your name to `reason`.

Target: review new reports within 24 hours (promised in the terms of use).

## Add or remove a moderator

Moderators can also read every report through the API (RLS `is_moderator()`).

```sql
-- Find the user id by display name.
select id, display_name from public.profiles where display_name ilike '%name%';

insert into public.moderators (user_id) values ('<user id>');
delete from public.moderators where user_id = '<user id>';
```

## Open reports

```sql
select
  r.id, r.created_at, r.reason, r.details,
  r.listing_id, l.title as listing_title, l.status as listing_status,
  r.reported_user_id, u.display_name as reported_user,
  r.message_id, m.body as message_body,
  reporter.display_name as reporter
from public.reports r
join public.profiles reporter on reporter.id = r.reporter_id
left join public.listings l on l.id = r.listing_id
left join public.profiles u on u.id = r.reported_user_id
left join public.messages m on m.id = r.message_id
where r.status in ('open', 'reviewing')
order by r.created_at;
```

To see a reported conversation in full:

```sql
select m.created_at, p.display_name as sender, m.body
from public.messages m
join public.profiles p on p.id = m.sender_id
where m.conversation_id = (select conversation_id from public.messages where id = '<message id>')
order by m.created_at;
```

## Act on a listing

`moderate_listing` hides the listing (`status = 'removed'`), records the action
in `moderation_actions` and closes the listing's open reports as `actioned`.
The owner sees the listing as removed and cannot edit or reactivate it.

```sql
select public.moderate_listing('<listing id>', 'remove', 'Scam - <your name>');

-- Undo: puts back the status the listing had before the removal.
select public.moderate_listing('<listing id>', 'restore', 'Appeal accepted - <your name>');

-- History of a listing.
select * from public.moderation_actions where listing_id = '<listing id>' order by created_at;
```

Never change `listings.status` to `removed` by hand: there would be no audit
trail and the reports would stay open. `deleted` means the owner deleted it.

## Close a report without action

For reports about users or messages, or reports that do not break the terms:

```sql
update public.reports
set status = 'dismissed', resolved_at = now()   -- or 'actioned' if you acted
where id = '<report id>';
```

Blocking or closing user accounts is not available yet (see `docs/roadmap.md`).
