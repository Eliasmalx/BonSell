-- Listing views: the owner opening their own listing no longer counts as a view.
-- Visitors (signed in or not) still do; the app calls this once per listing
-- per screen visit. Same signature, so existing grants are kept.

create or replace function public.increment_listing_views(p_listing uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.listings
  set views_count = views_count + 1
  where id = p_listing
    and status = 'active'
    and user_id is distinct from auth.uid();
$$;
