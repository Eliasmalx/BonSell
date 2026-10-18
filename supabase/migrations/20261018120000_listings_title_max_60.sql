-- Lower the listing title limit from 100 to 60 characters.
--
-- Existing listings keep their title: the 60-character limit is enforced only
-- when a listing is created or its title changes. A NOT VALID check constraint
-- is not used because Postgres re-checks it on every UPDATE of the row, which
-- would block unrelated updates (e.g. soft-deleting via `status`) on listings
-- whose title is already longer than 60.
--
-- The original `listings_title_check` (5..100) stays as the hard bound for all
-- rows. Keep LISTING_TITLE_MAX in src/lib/listing-validation.ts in sync.

create or replace function public.enforce_listing_title_max()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (tg_op = 'INSERT' or new.title is distinct from old.title)
     and char_length(new.title) > 60 then
    raise exception 'listing title must be 60 characters or fewer'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger enforce_listings_title_max
  before insert or update of title on public.listings
  for each row execute function public.enforce_listing_title_max();
