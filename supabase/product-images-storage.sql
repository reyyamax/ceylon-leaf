-- Ceylon Leaf product image upload/delete access for the inventory admin allow-list.
-- Before running this file, create a PUBLIC bucket named `product-images` in
-- Supabase Dashboard > Storage. Public only enables image downloads by URL;
-- these policies still restrict writes to authenticated `public.admins` users.

begin;

drop policy if exists "Ceylon admins can upload product images" on storage.objects;
create policy "Ceylon admins can upload product images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] = 'products'
  and exists (
    select 1 from public.admins a where a.user_id = (select auth.uid())
  )
);

drop policy if exists "Ceylon admins can delete product images" on storage.objects;
create policy "Ceylon admins can delete product images"
on storage.objects for delete to authenticated
using (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] = 'products'
  and exists (
    select 1 from public.admins a where a.user_id = (select auth.uid())
  )
);

commit;
