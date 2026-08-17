-- ---------------------------------------------------------------------------
-- PRODUCT IMAGES STORAGE BUCKET
-- ---------------------------------------------------------------------------
-- Used by POST /api/admin/uploads/product-image (src/modules/admin) to store
-- product/variant photography uploaded from the Admin Dashboard.
--
-- public = true so the storefront (ProductCard, ImageGallery, etc.) can load
-- images directly via their public URL, the same way the seeded
-- picsum.photos URLs already work today — no signed URLs, no extra
-- round-trip. All writes go through the backend's service-role Supabase
-- client (src/supabase/client.ts), which bypasses RLS entirely, so no
-- storage.objects policy is required for the upload path itself; the
-- policies below only cover public read access for the storefront/browser.
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "public read product-images"
  on storage.objects for select
  using (bucket_id = 'product-images');
