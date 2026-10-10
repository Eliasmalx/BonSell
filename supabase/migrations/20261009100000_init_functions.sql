-- Shared helper functions used across the schema.

-- Keeps `updated_at` in sync on UPDATE, but ignores changes to `views_count`
-- so that incrementing listing views does not count as a content update.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  if (to_jsonb(new) - 'updated_at' - 'views_count')
     is not distinct from (to_jsonb(old) - 'updated_at' - 'views_count') then
    new.updated_at = old.updated_at;
  else
    new.updated_at = now();
  end if;
  return new;
end;
$$;
