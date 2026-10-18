-- Moved here from 20261009100400_profile_contact.sql, which ran before
-- public.listings existed and so failed on a fresh database
-- (check_function_bodies). Databases that already have the function get the
-- same definition again.

-- Returns the seller's contact details for an active listing only when the
-- seller enabled phone_revealed. The caller must be authenticated and not the
-- owner. Phone numbers never pass through a publicly readable table/view.
create or replace function public.get_seller_contact(p_listing uuid)
returns table (phone_e164 text, whatsapp_number text)
language sql
security definer
set search_path = public
stable
as $$
  select c.phone_e164, c.whatsapp_number
  from public.listings l
  join public.profile_contact c on c.user_id = l.user_id
  where l.id = p_listing
    and l.status = 'active'
    and c.phone_revealed
    and auth.uid() is not null
    and l.user_id <> auth.uid();
$$;
