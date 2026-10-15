-- Browser Blob uploads do not reliably populate Storage metadata fields before
-- the INSERT policy is evaluated. Keep authorization and file-type checks here;
-- the bucket's configured file-size limit remains enforced by Storage.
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
  );
