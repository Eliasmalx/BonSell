-- Tests for 20261021120000_listing_thumbnails.sql. Run with `npx supabase test db`.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(3);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a3', 'thumbs@test.local', '{}');

insert into public.listings (id, user_id, category_id, area_id, title, status)
values (
  '00000000-0000-0000-0004-000000000001',
  '00000000-0000-0000-0000-0000000000a3',
  (select id from public.categories order by id limit 1),
  (select id from public.areas order by id limit 1),
  'Listing with photos', 'paused'
);

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);

select lives_ok(
  $$ insert into public.listing_images (listing_id, storage_path, thumb_path, sort_order)
     values ('00000000-0000-0000-0004-000000000001',
       '00000000-0000-0000-0000-0000000000a3/00000000-0000-0000-0004-000000000001/1_0.jpg',
       '00000000-0000-0000-0000-0000000000a3/00000000-0000-0000-0004-000000000001/1_0_thumb.jpg',
       0) $$,
  'a thumbnail next to its photo is accepted'
);
select throws_ok(
  $$ insert into public.listing_images (listing_id, storage_path, thumb_path, sort_order)
     values ('00000000-0000-0000-0004-000000000001',
       '00000000-0000-0000-0000-0000000000a3/00000000-0000-0000-0004-000000000001/2_1.jpg',
       'someone-else/other-listing/x_thumb.jpg',
       1) $$,
  '23514', null,
  'a thumbnail in another folder is refused'
);
select lives_ok(
  $$ insert into public.listing_images (listing_id, storage_path, sort_order)
     values ('00000000-0000-0000-0004-000000000001',
       '00000000-0000-0000-0000-0000000000a3/00000000-0000-0000-0004-000000000001/3_2.jpg',
       2) $$,
  'photos without a thumbnail are still accepted'
);

select * from finish();
rollback;
