-- Private contact data. Never publicly readable: only the owner, or a buyer
-- through the get_seller_contact() RPC when the owner opted in.

create table public.profile_contact (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  phone_e164 text check (phone_e164 is null or phone_e164 ~ '^\+[1-9]\d{6,14}$'),
  phone_revealed boolean not null default false,
  whatsapp_number text check (
    whatsapp_number is null or whatsapp_number ~ '^\+[1-9]\d{6,14}$'
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profile_contact enable row level security;

create policy "profile_contact_select_own"
  on public.profile_contact
  for select
  to authenticated
  using (user_id = auth.uid());

create policy "profile_contact_insert_own"
  on public.profile_contact
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "profile_contact_update_own"
  on public.profile_contact
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create trigger set_profile_contact_updated_at
  before update on public.profile_contact
  for each row execute function public.set_updated_at();

-- get_seller_contact() is created in 20261019100000_get_seller_contact.sql:
-- it reads public.listings, which does not exist yet at this point.
