-- Storage bucket and policies for listing images.
-- Bucket is public (recommended). Images stored under per-user folders
-- {user_id}/{listing_id}/{uuid}.{ext}. Writes limited to the owner.

insert into storage.buckets (id, name, public)
values ('listing-images', 'listing-images', true)
on conflict (id) do nothing;

-- Read: anyone can read listing images
create policy "listing_images_public_read"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'listing-images');

-- Insert: only authenticated, and the folder path must start with their own uid
create policy "listing_images_insert_owner"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'listing-images'
    and array_length(storage.foldername(name), 1) = 3
    and (storage.foldername(name))[1] = auth.uid()::text
    and (storage.extension(name) in ('jpg','jpeg','webp','png'))
    and (metadata->>'mimetype') in ('image/jpeg','image/webp','image/png')
    and (metadata->>'size')::bigint <= 5 * 1024 * 1024
  );

-- Update: only the owner of the object
create policy "listing_images_update_owner"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'listing-images' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'listing-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- Delete: only the owner of the object
create policy "listing_images_delete_owner"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'listing-images' and (storage.foldername(name))[1] = auth.uid()::text);
