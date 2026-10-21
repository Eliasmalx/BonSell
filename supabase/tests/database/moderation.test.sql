-- Tests for 20261021110000_moderation_and_deleted_status.sql. Run with `npx supabase test db`.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(15);

-- Fixtures (as postgres) --------------------------------------------------------------
-- A owns the listings, M is a moderator, R reports.

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a2', 'owner@test.local', '{}'),
  ('00000000-0000-0000-0000-0000000000d2', 'mod@test.local', '{}'),
  ('00000000-0000-0000-0000-0000000000e2', 'reporter@test.local', '{}');

insert into public.moderators (user_id) values ('00000000-0000-0000-0000-0000000000d2');

insert into public.listings (id, user_id, category_id, area_id, title, status)
select id::uuid, '00000000-0000-0000-0000-0000000000a2',
  (select id from public.categories order by id limit 1),
  (select id from public.areas order by id limit 1),
  title, 'active'
from (values
  ('00000000-0000-0000-0003-000000000001', 'Listing to moderate'),
  ('00000000-0000-0000-0003-000000000002', 'Listing to delete')
) as v(id, title);

insert into public.reports (reporter_id, listing_id, reason) values
  ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0003-000000000001', 'scam');

-- Owner --------------------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);

select throws_ok(
  $$ update public.listings set status = 'removed'
     where id = '00000000-0000-0000-0003-000000000002' $$,
  '42501', null,
  'an owner cannot mark their listing as removed'
);
select lives_ok(
  $$ update public.listings set status = 'deleted'
     where id = '00000000-0000-0000-0003-000000000002' $$,
  'an owner can delete their listing'
);
select is(
  (select count(*)::int from public.listings
   where id = '00000000-0000-0000-0003-000000000002' and status = 'deleted'),
  1,
  'the deleted listing has status deleted'
);
-- RLS hides rows that fail USING, so the update silently changes nothing.
update public.listings set status = 'active' where id = '00000000-0000-0000-0003-000000000002';
select is(
  (select status from public.listings where id = '00000000-0000-0000-0003-000000000002'),
  'deleted',
  'an owner cannot reactivate a deleted listing'
);
select throws_ok(
  $$ select public.moderate_listing('00000000-0000-0000-0003-000000000001', 'remove') $$,
  '42501', 'NOT_MODERATOR',
  'a non-moderator cannot call moderate_listing'
);
select throws_ok(
  $$ insert into public.moderation_actions (listing_id, action, previous_status)
     values ('00000000-0000-0000-0003-000000000001', 'remove', 'active') $$,
  '42501', null,
  'nobody can write the audit trail directly'
);

-- Moderator ------------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000d2","role":"authenticated"}', true);

select is(
  public.moderate_listing('00000000-0000-0000-0003-000000000001', 'remove', 'Scam'),
  'removed',
  'a moderator can remove a listing'
);
select is(
  (select status from public.reports where listing_id = '00000000-0000-0000-0003-000000000001'),
  'actioned',
  'removing a listing closes its open reports'
);
select is(
  (select resolved_by from public.reports where listing_id = '00000000-0000-0000-0003-000000000001'),
  '00000000-0000-0000-0000-0000000000d2'::uuid,
  'the report records which moderator resolved it'
);
select is(
  (select count(*)::int from public.moderation_actions
   where listing_id = '00000000-0000-0000-0003-000000000001'
     and moderator_id = '00000000-0000-0000-0000-0000000000d2'
     and action = 'remove' and previous_status = 'active' and reason = 'Scam'),
  1,
  'the removal is in the audit trail'
);
select is(
  public.moderate_listing('00000000-0000-0000-0003-000000000001', 'restore'),
  'active',
  'restoring puts back the status before the removal'
);
select throws_ok(
  $$ select public.moderate_listing('00000000-0000-0000-0003-000000000001', 'restore') $$,
  'P0001', 'LISTING_NOT_REMOVED',
  'only removed listings can be restored'
);
select throws_ok(
  $$ select public.moderate_listing('00000000-0000-0000-0003-000000000001', 'ban') $$,
  '22023', 'INVALID_ACTION',
  'unknown actions are refused'
);

-- Owner again: a removed listing is locked -------------------------------------------------

select public.moderate_listing('00000000-0000-0000-0003-000000000001', 'remove');
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
update public.listings set status = 'active' where id = '00000000-0000-0000-0003-000000000001';
select is(
  (select status from public.listings where id = '00000000-0000-0000-0003-000000000001'),
  'removed',
  'an owner cannot reactivate a removed listing'
);

-- Anonymous --------------------------------------------------------------------------------

reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok(
  $$ select public.moderate_listing('00000000-0000-0000-0003-000000000001', 'restore') $$,
  '42501', null,
  'anon cannot call moderate_listing'
);

select * from finish();
rollback;
