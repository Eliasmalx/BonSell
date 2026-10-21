-- Tests for 20261021100000_security_hardening.sql. Run with `npx supabase test db`.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(16);

-- Fixtures (as postgres: no RLS, no rate limits) ------------------------------

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'a@test.local', '{}'),
  ('00000000-0000-0000-0000-0000000000b1', 'b@test.local', '{}'),
  ('00000000-0000-0000-0000-0000000000c1', 'c@test.local',
    jsonb_build_object('display_name', repeat('x', 80)));

insert into public.profile_contact (user_id, phone_e164, phone_revealed)
values ('00000000-0000-0000-0000-0000000000b1', '+5997000001', true);

-- 101 active listings by B, all with a revealed contact.
insert into public.listings (id, user_id, category_id, area_id, title)
select
  ('00000000-0000-0000-0001-' || lpad(i::text, 12, '0'))::uuid,
  '00000000-0000-0000-0000-0000000000b1',
  (select id from public.categories order by id limit 1),
  (select id from public.areas order by id limit 1),
  'Listing ' || i
from generate_series(1, 101) as i;

-- A paused listing by A.
insert into public.listings (id, user_id, category_id, area_id, title, status)
values (
  '00000000-0000-0000-0002-000000000001',
  '00000000-0000-0000-0000-0000000000a1',
  (select id from public.categories order by id limit 1),
  (select id from public.areas order by id limit 1),
  'Normal listing', 'paused'
);

-- M33 -----------------------------------------------------------------------------

select is(
  (select char_length(display_name) from public.profiles
   where id = '00000000-0000-0000-0000-0000000000c1'),
  50,
  'handle_new_user truncates display_name from metadata to 50 characters'
);

-- M25 -----------------------------------------------------------------------------

select is(
  (select confdeltype::text from pg_constraint where conname = 'reports_resolved_by_fkey'),
  'n',
  'reports.resolved_by is on delete set null'
);

-- As user A -----------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

-- B1
select throws_ok(
  $$ update public.profiles set rating_avg = 5, rating_count = 999
     where id = '00000000-0000-0000-0000-0000000000a1' $$,
  '42501', null,
  'a user cannot change their own rating aggregates'
);
select lives_ok(
  $$ update public.profiles set display_name = 'Alice', bio = 'hi'
     where id = '00000000-0000-0000-0000-0000000000a1' $$,
  'a user can still edit their editable profile fields'
);

-- B2
select throws_ok(
  $$ insert into public.listings (user_id, category_id, area_id, title, created_at)
     values ('00000000-0000-0000-0000-0000000000a1',
       (select id from public.categories order by id limit 1),
       (select id from public.areas order by id limit 1),
       'Backdated', now() - interval '2 days') $$,
  '42501', null,
  'a user cannot set created_at on insert'
);
select throws_ok(
  $$ insert into public.listings (user_id, category_id, area_id, title, views_count)
     values ('00000000-0000-0000-0000-0000000000a1',
       (select id from public.categories order by id limit 1),
       (select id from public.areas order by id limit 1),
       'Inflated', 500) $$,
  '42501', null,
  'a user cannot set views_count on insert'
);
select lives_ok(
  $$ insert into public.listings (user_id, category_id, area_id, title, description,
       price_cents, status, condition, is_negotiable)
     values ('00000000-0000-0000-0000-0000000000a1',
       (select id from public.categories order by id limit 1),
       (select id from public.areas order by id limit 1),
       'Like the app', '', 1500, 'paused', 'good', false) $$,
  'a user can still create a listing with the columns the app sends'
);
select throws_ok(
  $$ update public.listings set created_at = now() + interval '1 year'
     where id = '00000000-0000-0000-0002-000000000001' $$,
  '42501', null,
  'a user cannot move created_at on update'
);
select throws_ok(
  $$ update public.listings set views_count = 999
     where id = '00000000-0000-0000-0002-000000000001' $$,
  '42501', null,
  'a user cannot change views_count on update'
);
select lives_ok(
  $$ update public.listings set title = 'Edited title', status = 'active'
     where id = '00000000-0000-0000-0002-000000000001' $$,
  'a user can still edit and activate their listing'
);

-- M22
select throws_ok(
  $$ insert into public.listing_images (listing_id, storage_path)
     values ('00000000-0000-0000-0002-000000000001',
       '00000000-0000-0000-0000-0000000000b1/00000000-0000-0000-0001-000000000001/x.jpg') $$,
  '42501', null,
  'an image row cannot point at another user''s folder'
);
select lives_ok(
  $$ insert into public.listing_images (listing_id, storage_path)
     values ('00000000-0000-0000-0002-000000000001',
       '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0002-000000000001/x.jpg') $$,
  'an image row inside the owner''s listing folder is accepted'
);

-- M24: contact limit
select is(
  (select count(*)::int from generate_series(1, 100) as i,
     lateral public.get_seller_contact(
       ('00000000-0000-0000-0001-' || lpad(i::text, 12, '0'))::uuid)),
  100,
  'the contact of 100 different listings can be seen in 24 h'
);
select is(
  (select phone_e164 from public.get_seller_contact('00000000-0000-0000-0001-000000000001')),
  '+5997000001',
  'seeing an already seen listing again does not count against the limit'
);
select throws_ok(
  $$ select * from public.get_seller_contact('00000000-0000-0000-0001-000000000101') $$,
  'P0001', 'RATE_LIMIT_CONTACT_DAILY',
  'the 101st different listing in 24 h is refused'
);

-- M24: views RPC
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok(
  $$ select public.increment_listing_views('00000000-0000-0000-0001-000000000001') $$,
  '42501', null,
  'anon cannot call increment_listing_views'
);

select * from finish();
rollback;
