-- Seed test data: 5 users + 30 listings (6 each), all active. No images.
-- Password for all test accounts: Test1234!
-- Auth token columns must be '' (not null): GoTrue cannot read null tokens and
-- sign-in fails with "Database error querying schema".

-- 1. Auth users (fixed UUIDs for idempotency)
insert into auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  invited_at,
  confirmation_token,
  confirmation_sent_at,
  recovery_token,
  recovery_sent_at,
  email_change_token_new,
  email_change,
  email_change_sent_at,
  last_sign_in_at,
  raw_app_meta_data,
  raw_user_meta_data,
  is_super_admin,
  created_at,
  updated_at,
  phone,
  phone_confirmed_at,
  phone_change,
  phone_change_token,
  phone_change_sent_at,
  email_change_token_current,
  email_change_confirm_status,
  banned_until,
  reauthentication_token,
  reauthentication_sent_at,
  is_sso_user,
  deleted_at,
  is_anonymous
) values
  (
    '11111111-1111-4111-8111-111111111111',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'ana.bonaire@example.com',
    crypt('Test1234!', gen_salt('bf')),
    now(),
    null, '', null, '', null, '', '', null, null,
    '{"provider":"email","providers":["email"]}',
    '{"display_name":"Ana B."}',
    false,
    now(),
    now(),
    null, null, '', '', null, '', 0, null, '', null, false, null, false
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'jeroen.dive@example.com',
    crypt('Test1234!', gen_salt('bf')),
    now(),
    null, '', null, '', null, '', '', null, null,
    '{"provider":"email","providers":["email"]}',
    '{"display_name":"Jeroen D."}',
    false,
    now(),
    now(),
    null, null, '', '', null, '', 0, null, '', null, false, null, false
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'marisol.market@example.com',
    crypt('Test1234!', gen_salt('bf')),
    now(),
    null, '', null, '', null, '', '', null, null,
    '{"provider":"email","providers":["email"]}',
    '{"display_name":"Marisol R."}',
    false,
    now(),
    now(),
    null, null, '', '', null, '', 0, null, '', null, false, null, false
  ),
  (
    '44444444-4444-4444-8444-444444444444',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'kevin.repairs@example.com',
    crypt('Test1234!', gen_salt('bf')),
    now(),
    null, '', null, '', null, '', '', null, null,
    '{"provider":"email","providers":["email"]}',
    '{"display_name":"Kevin T."}',
    false,
    now(),
    now(),
    null, null, '', '', null, '', 0, null, '', null, false, null, false
  ),
  (
    '55555555-5555-4555-8555-555555555555',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'dana.community@example.com',
    crypt('Test1234!', gen_salt('bf')),
    now(),
    null, '', null, '', null, '', '', null, null,
    '{"provider":"email","providers":["email"]}',
    '{"display_name":"Dana S."}',
    false,
    now(),
    now(),
    null, null, '', '', null, '', 0, null, '', null, false, null, false
  )
on conflict (id) do nothing;

-- 2. Identities (email/password)
insert into auth.identities (
  provider_id,
  id,
  user_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at
) values
  ('11111111-1111-4111-8111-111111111111','11111111-1111-4111-8111-111111111111','11111111-1111-4111-8111-111111111111','{"sub":"11111111-1111-4111-8111-111111111111","email":"ana.bonaire@example.com"}','email',now(),now(),now()),
  ('22222222-2222-4222-8222-222222222222','22222222-2222-4222-8222-222222222222','22222222-2222-4222-8222-222222222222','{"sub":"22222222-2222-4222-8222-222222222222","email":"jeroen.dive@example.com"}','email',now(),now(),now()),
  ('33333333-3333-4333-8333-333333333333','33333333-3333-4333-8333-333333333333','33333333-3333-4333-8333-333333333333','{"sub":"33333333-3333-4333-8333-333333333333","email":"marisol.market@example.com"}','email',now(),now(),now()),
  ('44444444-4444-4444-8444-444444444444','44444444-4444-4444-8444-444444444444','44444444-4444-4444-8444-444444444444','{"sub":"44444444-4444-4444-8444-444444444444","email":"kevin.repairs@example.com"}','email',now(),now(),now()),
  ('55555555-5555-4555-8555-555555555555','55555555-5555-4555-8555-555555555555','55555555-5555-4555-8555-555555555555','{"sub":"55555555-5555-4555-8555-555555555555","email":"dana.community@example.com"}','email',now(),now(),now())
-- Supabase versions use different unique keys for auth.identities.
on conflict do nothing;

-- 3. Profiles
insert into public.profiles (id, display_name, area_id, bio) values
  ('11111111-1111-4111-8111-111111111111','Ana B.', (select id from public.areas where slug='kralendijk'), 'Local seller offering rentals, small items and home essentials on Bonaire.'),
  ('22222222-2222-4222-8222-222222222222','Jeroen D.', (select id from public.areas where slug='rincon'), 'Dive instructor and water sports enthusiast based in Rincon.'),
  ('33333333-3333-4333-8333-333333333333','Marisol R.', (select id from public.areas where slug='playa'), 'Friendly marketplace seller with a focus on home, garden and fashion.'),
  ('44444444-4444-4444-8444-444444444444','Kevin T.', (select id from public.areas where slug='hato'), 'Tech repairs, upgrades and small jobs around Hato.'),
  ('55555555-5555-4555-8555-555555555555','Dana S.', (select id from public.areas where slug='sorobon'), 'Community events, pets and giving items a second life in Sorobon.')
on conflict (id) do update set
  display_name = excluded.display_name,
  area_id = excluded.area_id,
  bio = excluded.bio;

-- 4. Listings (30 total, 6 per user). All active. No images.
insert into public.listings (id, user_id, category_id, area_id, title, description, price_cents, status, condition, is_negotiable) values
-- Ana B. (1111...) - kralendijk
('a1000001-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111',(select id from public.categories where slug='housing'),(select id from public.areas where slug='kralendijk'),'1BR apartment for rent in Kralendijk','Quiet 1-bedroom apartment near town center. AC, Wi-Fi ready, water included. Available now.',55000,'active','good',true),
('a1000002-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111',(select id from public.categories where slug='vehicles'),(select id from public.areas where slug='kralendijk'),'Reliable compact car for sale','Well-maintained compact car, perfect for Bonaire roads. Recent service, clean inside/out.',375000,'active','good',true),
('a1000003-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111',(select id from public.categories where slug='home-garden'),(select id from public.areas where slug='kralendijk'),'Solid wood dining table set','Extendable dining table with 4 chairs. Sturdy, good condition. Fits well in island home.',85000,'active','good',true),
('a1000004-0000-4000-8000-000000000004','11111111-1111-4111-8111-111111111111',(select id from public.categories where slug='services'),(select id from public.areas where slug='kralendijk'),'House cleaning service - Kralendijk','Reliable weekly or biweekly cleaning. Supplies included. Flexible schedule.',2000,'active',null,true),
('a1000005-0000-4000-8000-000000000005','11111111-1111-4111-8111-111111111111',(select id from public.categories where slug='tech-electronics'),(select id from public.areas where slug='kralendijk'),'Wi-Fi mesh router kit','Dual-band mesh Wi-Fi kit to cover your home. Easy setup, works well for thick walls.',4500,'active','like_new',true),
('a1000006-0000-4000-8000-000000000006','11111111-1111-4111-8111-111111111111',(select id from public.categories where slug='flea-market-free'),(select id from public.areas where slug='kralendijk'),'Free stack of plastic storage bins','Clean stackable bins, various sizes. Useful for move or storage. Pickup only.',0,'active','good',false),

-- Jeroen D. (2222...) - rincon
('b2000001-0000-4000-8000-000000000001','22222222-2222-4222-8222-222222222222',(select id from public.categories where slug='boats-diving'),(select id from public.areas where slug='rincon'),'Used scuba tank set','Aluminum 80 tank with valve, in good hydro date window. Great for shore dives around Rincon.',65000,'active','good',true),
('b2000002-0000-4000-8000-000000000002','22222222-2222-4222-8222-222222222222',(select id from public.categories where slug='boats-diving'),(select id from public.areas where slug='rincon'),'Dive weights and belt','Complete set of soft dive weights with sturdy belt. Balanced and ready to use.',1500,'active','good',true),
('b2000003-0000-4000-8000-000000000003','22222222-2222-4222-8222-222222222222',(select id from public.categories where slug='housing'),(select id from public.areas where slug='rincon'),'Room for rent in Rincon','Private room in quiet house, shared kitchen/bath. Close to dive shops and shore entries.',37500,'active','good',true),
('b2000004-0000-4000-8000-000000000004','22222222-2222-4222-8222-222222222222',(select id from public.categories where slug='vehicles'),(select id from public.areas where slug='rincon'),'Pickup truck - work ready','Reliable pickup, great for gear and island runs. Serviced regularly, solid tires.',425000,'active','good',true),
('b2000005-0000-4000-8000-000000000005','22222222-2222-4222-8222-222222222222',(select id from public.categories where slug='tech-electronics'),(select id from public.areas where slug='rincon'),'Waterproof action camera','GoPro-style action cam, waterproof case included. Perfect for snorkeling and dives.',5500,'active','like_new',true),
('b2000006-0000-4000-8000-000000000006','22222222-2222-4222-8222-222222222222',(select id from public.categories where slug='pets'),(select id from public.areas where slug='rincon'),'Large dog crate for sale','Sturdy, foldable large dog crate. Easy to transport, clean and well kept.',2500,'active','good',true),

-- Marisol R. (3333...) - playa
('c3000001-0000-4000-8000-000000000001','33333333-3333-4333-8333-333333333333',(select id from public.categories where slug='fashion-baby-kids'),(select id from public.areas where slug='playa'),'Kids beachwear set - size 4–6','Colorful UV rashguards + shorts set. Light, quick-dry and barely worn.',1500,'active','like_new',true),
('c3000002-0000-4000-8000-000000000002','33333333-3333-4333-8333-333333333333',(select id from public.categories where slug='home-garden'),(select id from public.areas where slug='playa'),'Potted tropical plants','Healthy mix of low-maintenance island plants. Great for patio or balcony.',800,'active','good',true),
('c3000003-0000-4000-8000-000000000003','33333333-3333-4333-8333-333333333333',(select id from public.categories where slug='flea-market-free'),(select id from public.areas where slug='playa'),'Free woven baskets set','Set of 3 hand-woven baskets. Clean, sturdy, useful for storage.',0,'active','good',false),
('c3000004-0000-4000-8000-000000000004','33333333-3333-4333-8333-333333333333',(select id from public.categories where slug='pets'),(select id from public.areas where slug='playa'),'Cat scratch post - solid wood base','Sturdy cat scratch post with sisal rope. Keeps claws busy and furniture safe.',2500,'active','good',true),
('c3000005-0000-4000-8000-000000000005','33333333-3333-4333-8333-333333333333',(select id from public.categories where slug='housing'),(select id from public.areas where slug='playa'),'Studio apartment near Playa','Cozy studio, walking distance to beach and shops. Ceiling fan, private entrance.',47500,'active','good',true),
('c3000006-0000-4000-8000-000000000006','33333333-3333-4333-8333-333333333333',(select id from public.categories where slug='services'),(select id from public.areas where slug='playa'),'Laundry and ironing service','Wash, dry and fold per load. Pickup/drop-off available in Playa area.',1500,'active',null,true),

-- Kevin T. (4444...) - hato
('d4000001-0000-4000-8000-000000000001','44444444-4444-4444-8444-444444444444',(select id from public.categories where slug='services'),(select id from public.areas where slug='hato'),'Phone and tablet repair - Hato','Screen replacements, battery swaps, charging ports. Quick turnaround, fair prices.',2500,'active',null,true),
('d4000002-0000-4000-8000-000000000002','44444444-4444-4444-8444-444444444444',(select id from public.categories where slug='tech-electronics'),(select id from public.areas where slug='hato'),'Refurbished 14" laptop','Solid everyday laptop, upgraded RAM/SSD. Clean install, ready to work.',12500,'active','good',true),
('d4000003-0000-4000-8000-000000000003','44444444-4444-4444-8444-444444444444',(select id from public.categories where slug='vehicles'),(select id from public.areas where slug='hato'),'Motorcycle for sale - island ready','Lightweight motorcycle, economical and easy to park. Recent tune-up, runs great.',175000,'active','good',true),
('d4000004-0000-4000-8000-000000000004','44444444-4444-4444-8444-444444444444',(select id from public.categories where slug='home-garden'),(select id from public.areas where slug='hato'),'Garden tool set with wheelbarrow','Practical hand tools + small wheelbarrow. Great for yard work or projects.',4500,'active','good',true),
('d4000005-0000-4000-8000-000000000005','44444444-4444-4444-8444-444444444444',(select id from public.categories where slug='jobs'),(select id from public.areas where slug='hato'),'Handyman help needed - small jobs','Looking for part-time handyman for odd jobs around Hato. Flexible hours, paid per job.',0,'active',null,true),
('d4000006-0000-4000-8000-000000000006','44444444-4444-4444-8444-444444444444',(select id from public.categories where slug='flea-market-free'),(select id from public.areas where slug='hato'),'Free used plastic chairs','Set of 4 sturdy plastic chairs. Solid, usable as-is. Pickup in Hato.',0,'active','good',false),

-- Dana S. (5555...) - sorobon
('e5000001-0000-4000-8000-000000000001','55555555-5555-4555-8555-555555555555',(select id from public.categories where slug='events-community'),(select id from public.areas where slug='sorobon'),'Beach cleanup - Sorobon Saturday','Community beach cleanup this Saturday. Gloves/bags provided. All volunteers welcome, free to join.',0,'active',null,false),
('e5000002-0000-4000-8000-000000000002','55555555-5555-4555-8555-555555555555',(select id from public.categories where slug='pets'),(select id from public.areas where slug='sorobon'),'Young friendly cat looking for home','Sweet, vaccinated young cat looking for a safe home in Sorobon area. Indoor preferred.',0,'active',null,false),
('e5000003-0000-4000-8000-000000000003','55555555-5555-4555-8555-555555555555',(select id from public.categories where slug='fashion-baby-kids'),(select id from public.areas where slug='sorobon'),'Toddler sandals - size 6–7','Soft-soled toddler sandals, breathable and comfy for beach walks. Worn lightly.',800,'active','like_new',true),
('e5000004-0000-4000-8000-000000000004','55555555-5555-4555-8555-555555555555',(select id from public.categories where slug='jobs'),(select id from public.areas where slug='sorobon'),'Part-time shop assistant - Sorobon','Friendly part-time help needed for small shop. Weekend shifts available, good vibes.',0,'active',null,true),
('e5000005-0000-4000-8000-000000000005','55555555-5555-4555-8555-555555555555',(select id from public.categories where slug='flea-market-free'),(select id from public.areas where slug='sorobon'),'Free small bookshelf','Lightweight 2-shelf wood bookshelf. Solid, just needs a new home. Pickup only.',0,'active','good',false),
('e5000006-0000-4000-8000-000000000006','55555555-5555-4555-8555-555555555555',(select id from public.categories where slug='events-community'),(select id from public.areas where slug='sorobon'),'Potluck sunset meetup - Sorobon','Monthly community potluck at Sorobon beach. Bring a dish, meet neighbors. Everyone welcome.',0,'active',null,false)
on conflict (id) do nothing;
