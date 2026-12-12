-- REVIEW BEFORE APPLYING. Existing bucket `product-images` is PUBLIC.
-- Only authorized catalog editors may upload. Prevent unrelated authenticated users
-- from filling the public product-images bucket. Review other bucket-wide policies.
BEGIN;
DROP POLICY IF EXISTS "Authenticated users can upload product images" ON storage.objects;
CREATE POLICY "Catalog editors can upload product images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'manufacturer'::public.app_role)
  )
);
COMMIT;
