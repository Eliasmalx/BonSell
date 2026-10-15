-- The client stores images at {user_id}/{listing_id}/{filename}.
-- storage.foldername(name) excludes the filename, so this path has two folders.
drop policy if exists "listing_images_insert_owner" on storage.objects;

create policy "listing_images_insert_owner"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'listing-images'
    and array_length(storage.foldername(name), 1) = 2
    and (storage.foldername(name))[1] = auth.uid()::text
    and storage.extension(name) in ('jpg', 'jpeg', 'webp', 'png')
    and (metadata->>'mimetype') in ('image/jpeg', 'image/webp', 'image/png')
    and (metadata->>'size')::bigint <= 5 * 1024 * 1024
  );
